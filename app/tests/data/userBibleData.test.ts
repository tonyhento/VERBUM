/**
 * @jest-environment node
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { migrateUserDatabase } from '@/database/migrations';
import { createAnnotationsRepository } from '@/repositories/annotationsRepository';
import { createJournalRepository } from '@/repositories/journalRepository';
import { createOwnerRepository } from '@/repositories/ownerRepository';
import { createReadingRepository } from '@/repositories/readingRepository';
import { uuidv7 } from '@/utils/ids';

import { openNodeDatabase } from '../helpers/nodeSqlite';

let dir: string;
let file: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'verbum-bibledata-'));
  file = join(dir, 'user.db');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

async function open() {
  const db = openNodeDatabase(file);
  await migrateUserDatabase(db);
  return db;
}

const john316 = { book: 'JHN', chapter: 3, verseStart: 16, verseEnd: 16 };

describe('identificadores', () => {
  it('gera UUID v7 válidos, únicos e ordenados no tempo', () => {
    const a = uuidv7(1_000);
    const b = uuidv7(2_000);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a < b).toBe(true);
    expect(new Set(Array.from({ length: 500 }, () => uuidv7())).size).toBe(500);
  });
});

describe('grifos e favoritos (D-030, D-032)', () => {
  it('grifa, troca a cor e remove sem afetar favoritos e anotações', async () => {
    const db = await open();
    const repo = createAnnotationsRepository(db, 'guest');
    await repo.setHighlight(john316, 'yellow');
    await repo.addFavorite(john316);
    const noteId = await repo.createNote(john316, 'Amor que se doa.');

    await repo.setHighlight(john316, 'blue');
    let chapter = await repo.getChapter('JHN', 3);
    expect(chapter.highlights.get(16)).toBe('blue');

    await repo.removeHighlight(john316);
    chapter = await repo.getChapter('JHN', 3);
    expect(chapter.highlights.has(16)).toBe(false);
    expect(chapter.favorites.has(16)).toBe(true);
    expect(chapter.notes.map((n) => n.id)).toEqual([noteId]);
    await db.closeAsync();
  });

  it('aplica grifo e favorito a cada versículo de um intervalo, removíveis um a um', async () => {
    const db = await open();
    const repo = createAnnotationsRepository(db, 'guest');
    await repo.setHighlight({ book: 'PSA', chapter: 23, verseStart: 1, verseEnd: 3 }, 'green');
    await repo.addFavorite({ book: 'PSA', chapter: 23, verseStart: 1, verseEnd: 3 });
    await repo.removeHighlight({ book: 'PSA', chapter: 23, verseStart: 2, verseEnd: 2 });
    const chapter = await repo.getChapter('PSA', 23);
    expect([...chapter.highlights.keys()].sort()).toEqual([1, 3]);
    expect(chapter.favorites.size).toBe(3);
    expect(await repo.counts()).toEqual({ highlights: 2, favorites: 3, notes: 0 });
    await db.closeAsync();
  });

  it('é idempotente e preserva o id ao grifar de novo (base para sincronização)', async () => {
    const db = await open();
    const repo = createAnnotationsRepository(db, 'guest');
    await repo.setHighlight(john316, 'pink');
    const [first] = await repo.listHighlights(10);
    await repo.removeHighlight(john316);
    await repo.setHighlight(john316, 'lavender');
    const [again] = await repo.listHighlights(10);
    expect(again!.id).toBe(first!.id);
    expect(again!.color).toBe('lavender');
    expect(await db.getAllAsync('SELECT * FROM highlights')).toHaveLength(1);
    await db.closeAsync();
  });

  it('rejeita cores fora da paleta', async () => {
    const db = await open();
    const repo = createAnnotationsRepository(db, 'guest');
    await expect(repo.setHighlight(john316, 'red' as never)).rejects.toThrow();
    await db.closeAsync();
  });
});

describe('anotações', () => {
  it('cria, edita, lista e exclui', async () => {
    const db = await open();
    const repo = createAnnotationsRepository(db, 'guest');
    const id = await repo.createNote(
      { book: 'GEN', chapter: 41, verseStart: 5, verseEnd: 7 },
      '  Sete espigas.  ',
    );
    expect((await repo.getNote(id))?.body).toBe('Sete espigas.');
    await repo.updateNote(id, 'Sete espigas cheias.');
    expect((await repo.listNotes(10))[0]).toMatchObject({
      id,
      body: 'Sete espigas cheias.',
      verseStart: 5,
      verseEnd: 7,
    });
    await repo.deleteNote(id);
    expect(await repo.getNote(id)).toBeNull();
    expect(await repo.listNotes(10)).toEqual([]);
    await expect(repo.createNote(john316, '   ')).rejects.toThrow();
    await db.closeAsync();
  });
});

describe('Diário a partir da Bíblia', () => {
  it('grava referência, edição, texto, reflexão, data e identidade', async () => {
    const db = await open();
    const journal = createJournalRepository(db, 'guest');
    const id = await journal.createFromBible({
      range: { book: 'GEN', chapter: 41, verseStart: 5, verseEnd: 5 },
      quotedText: 'Dormiu de novo, e sonhou a segunda vez',
      reflection: '  Deus fala de novo.  ',
    });
    const entry = await journal.get(id);
    expect(entry).toMatchObject({
      kind: 'reflection',
      source: 'bible',
      body: 'Deus fala de novo.',
    });
    expect(entry?.refs).toEqual([
      {
        translationId: 'BLIVRE-2018',
        book: 'GEN',
        chapter: 41,
        verseStart: 5,
        verseEnd: 5,
        quotedText: 'Dormiu de novo, e sonhou a segunda vez',
      },
    ]);
    expect(new Date(entry!.createdAt).toString()).not.toBe('Invalid Date');
    const owner = await db.getFirstAsync<{ owner_id: string }>(
      'SELECT owner_id FROM journal_entries WHERE id = ?',
      [id],
    );
    expect(owner?.owner_id).toBe('guest');
    expect(await journal.count()).toBe(1);
    await db.closeAsync();
  });

  it('aceita registro sem reflexão', async () => {
    const db = await open();
    const journal = createJournalRepository(db, 'guest');
    const id = await journal.createFromBible({ range: john316, quotedText: 'Porque Deus amou' });
    expect((await journal.get(id))?.body).toBe('');
    await db.closeAsync();
  });
});

describe('posição, histórico e conclusão de leitura', () => {
  it('abrir não conta como lido; só marcar conclui', async () => {
    const db = await open();
    const reading = createReadingRepository(db, 'guest');
    await reading.recordVisit('JHN', 3);
    await reading.recordVisit('JHN', 3);
    await reading.recordVisit('PSA', 23);
    expect(await reading.completedCount()).toBe(0);
    expect((await reading.recentVisits())[0]).toMatchObject({
      book: 'PSA',
      chapter: 23,
      openCount: 1,
    });
    expect((await reading.recentVisits()).find((v) => v.book === 'JHN')?.openCount).toBe(2);

    await reading.markCompleted('JHN', 3);
    expect(await reading.completedChapters('JHN')).toEqual(new Set([3]));
    await reading.unmarkCompleted('JHN', 3);
    expect(await reading.completedCount()).toBe(0);
    expect(await reading.visitedChapters('JHN')).toEqual(new Set([3]));
    expect(await reading.lastActivity()).not.toBeNull();
    await db.closeAsync();
  });

  it('guarda a posição aproximada e a restaura depois de reabrir', async () => {
    let db = await open();
    await createReadingRepository(db, 'guest').savePosition('GEN', 41, 5);
    await db.closeAsync();
    db = await open();
    expect(await createReadingRepository(db, 'guest').getPosition()).toMatchObject({
      book: 'GEN',
      chapter: 41,
      verse: 5,
    });
    await db.closeAsync();
  });
});

describe('isolamento por identidade', () => {
  it('cada identidade vê apenas os próprios dados', async () => {
    const db = await open();
    await createOwnerRepository(db).activate({ id: 'conta-a', kind: 'account' });
    const guest = createAnnotationsRepository(db, 'guest');
    const account = createAnnotationsRepository(db, 'conta-a');
    await guest.setHighlight(john316, 'yellow');
    await guest.createNote(john316, 'Do visitante');
    await createJournalRepository(db, 'guest').createFromBible({ range: john316, quotedText: 'x' });
    await createReadingRepository(db, 'guest').savePosition('JHN', 3, 16);

    expect(await account.counts()).toEqual({ highlights: 0, favorites: 0, notes: 0 });
    expect((await account.getChapter('JHN', 3)).highlights.size).toBe(0);
    expect(await createJournalRepository(db, 'conta-a').count()).toBe(0);
    expect(await createReadingRepository(db, 'conta-a').getPosition()).toBeNull();
    await expect(
      account.updateNote((await guest.listNotes(1))[0]!.id, 'invasão'),
    ).resolves.toBeUndefined();
    expect((await guest.listNotes(1))[0]!.body).toBe('Do visitante');
    await db.closeAsync();
  });
});
