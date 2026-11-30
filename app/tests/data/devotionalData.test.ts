/**
 * @jest-environment node
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { LATEST_USER_DB_VERSION, migrateUserDatabase, migrations } from '@/database/migrations';
import { CONTENT_VERSION, devotionalForDate } from '@/features/devotional/content';
import { createDevotionalRepository, statusOf } from '@/repositories/devotionalRepository';
import { createJournalRepository } from '@/repositories/journalRepository';
import { createOwnerRepository } from '@/repositories/ownerRepository';

import { openNodeDatabase } from '../helpers/nodeSqlite';

let dir: string;
let file: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'verbum-devotional-'));
  file = join(dir, 'user.db');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

async function open() {
  const db = openNodeDatabase(file);
  await migrateUserDatabase(db);
  return db;
}

const DAY = '2026-11-29';
const dev = devotionalForDate(DAY);

describe('sessões do devocional (3.1)', () => {
  it('abrir é idempotente: uma sessão por identidade e data', async () => {
    const db = await open();
    const repo = createDevotionalRepository(db, 'guest');
    expect(statusOf(await repo.get(DAY))).toBe('not-started');
    const a = await repo.open(DAY, dev.id, CONTENT_VERSION);
    const b = await repo.open(DAY, dev.id, CONTENT_VERSION);
    expect(a.id).toBe(b.id);
    expect(a.currentStep).toBe('word');
    expect(statusOf(a)).toBe('in-progress');
    expect(await db.getFirstAsync('SELECT count(*) AS n FROM devotional_sessions')).toEqual({ n: 1 });
    await db.closeAsync();
  });

  it('a etapa mais avançada só cresce; voltar muda só a etapa atual', async () => {
    const db = await open();
    const repo = createDevotionalRepository(db, 'guest');
    await repo.open(DAY, dev.id, CONTENT_VERSION);
    await repo.goTo(DAY, 'reflection');
    const back = await repo.goTo(DAY, 'word');
    expect(back).toMatchObject({ currentStep: 'word', furthestStep: 'reflection' });
    expect(await repo.goTo('2026-01-01', 'prayer')).toBeNull();
    await db.closeAsync();
  });

  it('concluir é persistente e idempotente; revisitar não duplica nem desfaz', async () => {
    let db = await open();
    let repo = createDevotionalRepository(db, 'guest');
    await repo.open(DAY, dev.id, CONTENT_VERSION);
    const done = await repo.complete(DAY);
    expect(statusOf(done)).toBe('completed');
    const first = done!.completedAt;
    await repo.complete(DAY);
    await repo.open(DAY, dev.id, CONTENT_VERSION);
    await repo.goTo(DAY, 'word');
    await db.closeAsync();

    db = await open();
    repo = createDevotionalRepository(db, 'guest');
    const again = await repo.get(DAY);
    expect(again?.completedAt).toBe(first);
    expect(again?.currentStep).toBe('word');
    expect(await repo.completedCount()).toBe(1);
    expect((await repo.completedHistory()).map((s) => s.editorialDate)).toEqual([DAY]);
    await db.closeAsync();
  });

  it('lista a semana e isola identidades', async () => {
    const db = await open();
    await createOwnerRepository(db).activate({ id: 'acc-1', kind: 'account' });
    const guest = createDevotionalRepository(db, 'guest');
    const account = createDevotionalRepository(db, 'acc-1');
    await guest.open('2026-11-23', devotionalForDate('2026-11-23').id, CONTENT_VERSION);
    await guest.complete('2026-11-23');
    await guest.open(DAY, dev.id, CONTENT_VERSION);
    await guest.open('2026-11-30', devotionalForDate('2026-11-30').id, CONTENT_VERSION);

    const week = await guest.listBetween('2026-11-23', '2026-11-29');
    expect(week.map((s) => [s.editorialDate, statusOf(s)])).toEqual([
      ['2026-11-23', 'completed'],
      ['2026-11-29', 'in-progress'],
    ]);
    expect(await account.listBetween('2026-11-01', '2026-12-31')).toEqual([]);
    expect(await account.get(DAY)).toBeNull();
    await db.closeAsync();
  });

  it('rejeita data editorial fora do formato', async () => {
    const db = await open();
    const repo = createDevotionalRepository(db, 'guest');
    await expect(repo.open('29/11/2026', dev.id, CONTENT_VERSION)).rejects.toThrow();
    await db.closeAsync();
  });
});

describe('Diário a partir do devocional (3.1)', () => {
  const range = { book: dev.reference.book, chapter: dev.reference.chapter, verseStart: dev.reference.verse, verseEnd: dev.reference.verse };

  it('salvar de novo atualiza o mesmo registro; reflexão e oração são separadas', async () => {
    const db = await open();
    const journal = createJournalRepository(db, 'guest');
    const sourceRef = `${dev.id}@${DAY}`;
    const a = await journal.upsertFromDevotional({ sourceRef, kind: 'reflection', body: 'Primeira', range, quotedText: 'x' });
    const b = await journal.upsertFromDevotional({ sourceRef, kind: 'reflection', body: 'Segunda', range, quotedText: 'x' });
    const c = await journal.upsertFromDevotional({ sourceRef, kind: 'prayer', body: 'Senhor…', range, quotedText: 'x' });
    expect(a).toBe(b);
    expect(c).not.toBe(a);
    expect(await journal.count()).toBe(2);
    const entry = await journal.findBySourceRef(sourceRef, 'reflection');
    expect(entry).toMatchObject({ body: 'Segunda', source: 'devotional', kind: 'reflection' });
    expect(entry?.refs).toHaveLength(1);
    expect(entry?.refs[0]).toMatchObject({ ...range, translationId: 'BLIVRE-2018' });
    expect(await createJournalRepository(db, 'other').findBySourceRef(sourceRef, 'reflection')).toBeNull();
    await db.closeAsync();
  });

  it('a migração v3 → v4 preserva registros existentes do Diário', async () => {
    const db = openNodeDatabase(file);
    for (const m of migrations.filter((x) => x.version <= 3)) {
      await db.execAsync(m.sql + `PRAGMA user_version = ${m.version};`);
    }
    // Linha como a Etapa 2 gravava (sem as colunas das versões seguintes).
    const t = new Date().toISOString();
    await db.runAsync(
      `INSERT INTO journal_entries (id, owner_id, kind, body, source, created_at, updated_at)
       VALUES ('old', 'guest', 'reflection', 'Antes da v4', 'bible', ?, ?)`,
      [t, t],
    );
    expect(await migrateUserDatabase(db)).toBe(LATEST_USER_DB_VERSION);
    const list = await createJournalRepository(db, 'guest').list();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ body: 'Antes da v4', source: 'bible' });
    await db.closeAsync();
  });
});
