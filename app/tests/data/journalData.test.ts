/**
 * @jest-environment node
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { LATEST_USER_DB_VERSION, migrateUserDatabase, migrations } from '@/database/migrations';
import { buildJournalSearch } from '@/features/journal/search';
import { createAnnotationsRepository } from '@/repositories/annotationsRepository';
import { createJournalRepository } from '@/repositories/journalRepository';
import { createOwnerRepository } from '@/repositories/ownerRepository';
import type { VerseRange } from '@/types/userData';

import { openNodeDatabase } from '../helpers/nodeSqlite';

let dir: string;
let file: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'verbum-journal-'));
  file = join(dir, 'user.db');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

async function open() {
  const db = openNodeDatabase(file);
  await migrateUserDatabase(db);
  return db;
}

const john316: VerseRange = { book: 'JHN', chapter: 3, verseStart: 16, verseEnd: 16 };
const psalm23: VerseRange = { book: 'PSA', chapter: 23, verseStart: 1, verseEnd: 2 };
const ref = (r: VerseRange, quotedText: string) => ({ ...r, translationId: 'BLIVRE-2018', quotedText });

describe('Diário: migração v5 → v6 (5.1)', () => {
  it('preserva registros antigos e preenche categoria, data e revisão', async () => {
    const db = openNodeDatabase(file);
    for (const m of migrations.filter((x) => x.version <= 5)) await db.execAsync(m.sql + `PRAGMA user_version = ${m.version};`);
    const t = '2026-11-20T15:00:00.000Z';
    await db.execAsync(`
      INSERT INTO journal_entries (id, owner_id, kind, body, source, created_at, updated_at)
        VALUES ('b1', 'guest', 'reflection', 'Da Bíblia', 'bible', '${t}', '${t}');
      INSERT INTO journal_entry_refs (id, entry_id, owner_id, translation_id, book, chapter, verse_start, verse_end, quoted_text, created_at, updated_at)
        VALUES ('r1', 'b1', 'guest', 'BLIVRE-2018', 'JHN', 3, 16, 16, 'Porque Deus amou', '${t}', '${t}');
      INSERT INTO journal_entries (id, owner_id, kind, body, source, source_ref, created_at, updated_at)
        VALUES ('d1', 'guest', 'prayer', 'Senhor', 'devotional', 'dev-001@2026-11-26', '${t}', '${t}'),
               ('d2', 'guest', 'reflection', 'Pensei', 'plan', 'journey:x/x/01', '${t}', '${t}');
    `);
    expect(await migrateUserDatabase(db)).toBe(LATEST_USER_DB_VERSION);
    const rows = await db.getAllAsync<{ id: string; category: string; entry_date: string; revision: number }>(
      'SELECT id, category, entry_date, revision FROM journal_entries ORDER BY id',
    );
    expect(rows.map((r) => [r.id, r.category, r.revision])).toEqual([
      ['b1', 'verse', 1],
      ['d1', 'prayer', 1],
      ['d2', 'reflection', 1],
    ]);
    for (const r of rows) expect(r.entry_date).toMatch(/^2026-11-2[01]$/);
    const journal = createJournalRepository(db, 'guest');
    const bible = await journal.get('b1');
    expect(bible?.refs[0]).toMatchObject({ book: 'JHN', translationId: 'BLIVRE-2018', quotedText: 'Porque Deus amou' });
    expect(bible?.body).toBe('Da Bíblia');
    // A busca preenche o texto de busca dos registros antigos.
    expect((await journal.list(10, 0, { search: buildJournalSearch('biblia') })).map((e) => e.id)).toEqual(['b1']);
    await db.closeAsync();
  });
});

describe('Diário: registros (5.3)', () => {
  it('cria, edita e exclui; editar não muda o texto bíblico e soma revisão', async () => {
    const db = await open();
    const journal = createJournalRepository(db, 'guest');
    const id = await journal.create({
      category: 'gratitude',
      title: '  Um dia bom  ',
      body: 'Obrigado pela família.',
      refs: [ref(psalm23, 'O Senhor é o meu pastor')],
    });
    let entry = await journal.get(id);
    expect(entry).toMatchObject({ category: 'gratitude', kind: 'reflection', title: 'Um dia bom', source: 'free', revision: 1 });
    expect(entry?.entryDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(entry?.refs).toHaveLength(1);

    await journal.update(id, { category: 'prayer', title: '', body: 'Senhor, obrigado.', refs: entry!.refs });
    entry = await journal.get(id);
    expect(entry).toMatchObject({ category: 'prayer', title: null, body: 'Senhor, obrigado.', revision: 2 });
    expect(entry?.refs[0]?.quotedText).toBe('O Senhor é o meu pastor');

    // Trocar as passagens de um registro livre.
    await journal.update(id, { category: 'prayer', body: 'Senhor, obrigado.', refs: [ref(john316, 'Porque Deus amou')] });
    entry = await journal.get(id);
    expect(entry?.refs.map((r) => r.book)).toEqual(['JHN']);

    expect(await journal.remove(id)).toBe(true);
    expect(await journal.get(id)).toBeNull();
    expect(await journal.count()).toBe(0);
    // Exclusão lógica (preparação para sincronização).
    expect(await db.getFirstAsync('SELECT deleted_at IS NOT NULL AS gone, sync_state FROM journal_entries')).toEqual({
      gone: 1,
      sync_state: 'dirty',
    });
    await db.closeAsync();
  });

  it('não aceita registro vazio e não altera passagens de registros vindos da Bíblia', async () => {
    const db = await open();
    const journal = createJournalRepository(db, 'guest');
    await expect(journal.create({ category: 'free', body: '   ' })).rejects.toThrow('Registro vazio');
    const id = await journal.createFromBible({ range: john316, quotedText: 'Porque Deus amou', reflection: '' });
    await journal.update(id, { category: 'reflection', body: 'Agora escrevi.', refs: [] });
    const entry = await journal.get(id);
    expect(entry).toMatchObject({ category: 'reflection', body: 'Agora escrevi.', source: 'bible' });
    expect(entry?.refs).toHaveLength(1);
    await db.closeAsync();
  });

  it('excluir o registro não remove grifo, favorito ou anotação do mesmo versículo', async () => {
    const db = await open();
    const journal = createJournalRepository(db, 'guest');
    const annotations = createAnnotationsRepository(db, 'guest');
    await annotations.setHighlight(john316, 'yellow');
    await annotations.addFavorite(john316);
    await annotations.createNote(john316, 'Minha anotação');
    const id = await journal.createFromBible({ range: john316, quotedText: 'Porque Deus amou' });
    await journal.remove(id);
    const chapter = await annotations.getChapter('JHN', 3);
    expect(chapter.highlights.get(16)).toBe('yellow');
    expect(chapter.favorites.has(16)).toBe(true);
    expect(chapter.notes).toHaveLength(1);
    await db.closeAsync();
  });

  it('salvar de novo pelo devocional atualiza o mesmo registro', async () => {
    const db = await open();
    const journal = createJournalRepository(db, 'guest');
    const input = { sourceRef: 'dev-001@2026-11-26', kind: 'prayer' as const, range: john316, quotedText: 'x' };
    const a = await journal.upsertFromDevotional({ ...input, body: 'Primeira' });
    const b = await journal.upsertFromDevotional({ ...input, body: 'Segunda' });
    expect(a).toBe(b);
    expect(await journal.count()).toBe(1);
    expect(await journal.get(a)).toMatchObject({ category: 'prayer', body: 'Segunda', revision: 2 });
    await db.closeAsync();
  });
});

describe('Diário: listagem, filtros e busca (5.2)', () => {
  async function seed() {
    const db = await open();
    const journal = createJournalRepository(db, 'guest');
    await journal.create({ category: 'prayer', body: 'Senhor, cuida da minha mãe.', entryDate: '2026-11-01' });
    await journal.create({ category: 'gratitude', title: 'Café com amigos', body: 'Foi bom.', entryDate: '2026-11-10' });
    await journal.createFromBible({ range: psalm23, quotedText: 'O Senhor é o meu pastor', reflection: 'Descanso.' });
    await journal.upsertFromDevotional({
      source: 'plan',
      sourceRef: 'journey:jornada-conhecendo-jesus/jornada-conhecendo-jesus/01',
      kind: 'reflection',
      body: 'Deixaram as redes.',
      range: { book: 'MRK', chapter: 1, verseStart: 14, verseEnd: 20 },
      quotedText: 'x',
    });
    return { db, journal };
  }

  it('ordena do mais recente para o mais antigo e pagina', async () => {
    const { db, journal } = await seed();
    const all = await journal.list(10, 0);
    expect(all).toHaveLength(4);
    expect(all.map((e) => e.entryDate)).toEqual([...all.map((e) => e.entryDate)].sort().reverse());
    expect(all[all.length - 1]?.category).toBe('prayer');
    expect(await journal.list(2, 0)).toHaveLength(2);
    expect((await journal.list(2, 2)).map((e) => e.id)).not.toContain(all[0]!.id);
    await db.closeAsync();
  });

  it('filtra por categoria e conta por categoria', async () => {
    const { db, journal } = await seed();
    expect((await journal.list(10, 0, { category: 'verse' })).map((e) => e.source)).toEqual(['bible']);
    expect(await journal.countByCategory()).toEqual({ reflection: 1, prayer: 1, verse: 1, gratitude: 1, free: 0 });
    await db.closeAsync();
  });

  it.each([
    ['mae', 'prayer'],
    ['CAFÉ', 'gratidão via título'],
    ['oração', 'nome da categoria'],
    ['Salmos 23', 'referência'],
    ['Sl 23:2', 'versículo dentro do intervalo'],
    ['conhecendo jesus', 'título do conteúdo de origem'],
  ])('busca "%s" (%s)', async (q) => {
    const { db, journal } = await seed();
    const found = await journal.list(10, 0, { search: buildJournalSearch(q) });
    expect(found).toHaveLength(1);
    await db.closeAsync();
  });

  it('busca sem resultado e caracteres especiais são parâmetros, não SQL', async () => {
    const { db, journal } = await seed();
    expect(await journal.list(10, 0, { search: buildJournalSearch('xyzwq') })).toHaveLength(0);
    expect(await journal.list(10, 0, { search: buildJournalSearch("%' OR 1=1 --") })).toHaveLength(0);
    expect(await journal.list(10, 0, { search: buildJournalSearch('100%') })).toHaveLength(0);
    await db.closeAsync();
  });
});

describe('Diário: rascunhos e isolamento', () => {
  it('rascunho persiste após reabrir e é separado do registro salvo', async () => {
    let db = await open();
    let journal = createJournalRepository(db, 'guest');
    await journal.saveDraft('novo', { category: 'reflection', title: '', body: 'Pela metade', refs: [] });
    expect(await journal.count()).toBe(0);
    await db.closeAsync();
    db = await open();
    journal = createJournalRepository(db, 'guest');
    expect(await journal.getDraft('novo')).toMatchObject({ body: 'Pela metade', category: 'reflection' });
    await journal.deleteDraft('novo');
    expect(await journal.getDraft('novo')).toBeNull();
    await db.closeAsync();
  });

  it('cada identidade vê só os próprios registros e rascunhos', async () => {
    const db = await open();
    await createOwnerRepository(db).activate({ id: 'acc-1', kind: 'account' });
    const guest = createJournalRepository(db, 'guest');
    const other = createJournalRepository(db, 'acc-1');
    const id = await guest.create({ category: 'prayer', body: 'Só minha' });
    await guest.saveDraft('novo', { category: 'free', title: '', body: 'rascunho', refs: [] });
    expect(await other.list()).toHaveLength(0);
    expect(await other.get(id)).toBeNull();
    expect(await other.getDraft('novo')).toBeNull();
    expect(await other.remove(id)).toBe(false);
    expect(await other.update(id, { category: 'free', body: 'invasão' })).toBe(false);
    expect((await guest.get(id))?.body).toBe('Só minha');
    await db.closeAsync();
  });
});
