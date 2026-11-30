/**
 * @jest-environment node
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { LATEST_USER_DB_VERSION, migrateUserDatabase, migrations } from '@/database/migrations';
import { CATALOG_VERSION, contentSteps, getGuided, PLANS } from '@/features/explore/catalog';
import { createContentRepository } from '@/repositories/contentRepository';
import { createDevotionalRepository } from '@/repositories/devotionalRepository';
import { createOwnerRepository } from '@/repositories/ownerRepository';

import { openNodeDatabase } from '../helpers/nodeSqlite';

let dir: string;
let file: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'verbum-content-'));
  file = join(dir, 'user.db');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

async function open() {
  const db = openNodeDatabase(file);
  await migrateUserDatabase(db);
  return db;
}

const J1 = 'jornada-primeiros-passos-na-fe';
const J2 = 'jornada-conhecendo-jesus';
const steps1 = contentSteps('journey', J1);

describe('participação em conteúdos (4.1)', () => {
  it('iniciar é idempotente e a primeira jornada vira a principal', async () => {
    const db = await open();
    const repo = createContentRepository(db, 'guest');
    const a = await repo.start('journey', J1, CATALOG_VERSION, steps1[0]!);
    const b = await repo.start('journey', J1, CATALOG_VERSION, steps1[0]!);
    expect(a.id).toBe(b.id);
    expect(a).toMatchObject({ status: 'active', isPrimary: true, currentStepId: steps1[0] });
    expect(await db.getFirstAsync('SELECT count(*) AS n FROM content_enrollments')).toEqual({ n: 1 });
    // Várias participações ativas; só uma principal.
    await repo.start('journey', J2, CATALOG_VERSION, null);
    await repo.start('study', 'estudo-como-ler-a-biblia', CATALOG_VERSION, null);
    expect((await repo.list({ status: ['active'] })).length).toBe(3);
    expect((await repo.primaryJourney())?.contentId).toBe(J1);
    await repo.setPrimary('journey', J2);
    expect((await repo.primaryJourney())?.contentId).toBe(J2);
    await db.closeAsync();
  });

  it('abrir uma etapa não conclui; conclusão explícita, sem duplicar; completa ao fim', async () => {
    let db = await open();
    let repo = createContentRepository(db, 'guest');
    await repo.start('journey', J1, CATALOG_VERSION, steps1[0]!);
    await repo.setCurrentStep('journey', J1, steps1[1]!);
    expect(await repo.completedCount('journey', J1)).toBe(0);
    await repo.completeStep('journey', J1, steps1[0]!, steps1);
    await repo.completeStep('journey', J1, steps1[0]!, steps1);
    expect(await repo.completedCount('journey', J1)).toBe(1);
    await db.closeAsync();

    db = await open();
    repo = createContentRepository(db, 'guest');
    expect(await repo.get('journey', J1)).toMatchObject({ status: 'active', currentStepId: steps1[1] });
    for (const s of steps1) await repo.completeStep('journey', J1, s, steps1);
    const done = await repo.get('journey', J1);
    expect(done).toMatchObject({ status: 'completed', isPrimary: false });
    expect(done?.completedAt).toBeTruthy();
    expect(await repo.primaryJourney()).toBeNull();
    await db.closeAsync();
  });

  it('pausar mantém o progresso; encerrar mantém etapas; recomeçar reativa sem duplicar', async () => {
    const db = await open();
    const repo = createContentRepository(db, 'guest');
    await repo.start('journey', J2, CATALOG_VERSION, null);
    const steps = contentSteps('journey', J2);
    await repo.completeStep('journey', J2, steps[0]!, steps);
    await repo.pause('journey', J2);
    expect(await repo.get('journey', J2)).toMatchObject({ status: 'paused' });
    expect(await repo.completedCount('journey', J2)).toBe(1);
    expect((await repo.primaryJourney())?.contentId).toBe(J2);
    await repo.resume('journey', J2);
    await repo.end('journey', J2);
    expect(await repo.get('journey', J2)).toMatchObject({ status: 'ended', isPrimary: false });
    expect(await repo.completedCount('journey', J2)).toBe(1);
    await repo.start('journey', J2, CATALOG_VERSION, null);
    expect(await repo.get('journey', J2)).toMatchObject({ status: 'active' });
    expect(await db.getFirstAsync('SELECT count(*) AS n FROM content_enrollments')).toEqual({ n: 1 });
    expect((await repo.activity()).map((a) => a.action).reverse()).toEqual([
      'started',
      'step_completed',
      'paused',
      'resumed',
      'ended',
      'restarted',
    ]);
    await db.closeAsync();
  });

  it('plano: marcar e desmarcar capítulos; concluído só com todos', async () => {
    const db = await open();
    const repo = createContentRepository(db, 'guest');
    const plan = PLANS[0]!;
    const all = contentSteps('plan', plan.id);
    await repo.start('plan', plan.id, CATALOG_VERSION, 'GEN.1');
    await repo.completeStep('plan', plan.id, 'GEN.1', all);
    await repo.completeStep('plan', plan.id, 'GEN.2', all);
    await repo.uncompleteStep('plan', plan.id, 'GEN.2');
    expect([...(await repo.completedSteps('plan', plan.id)).keys()]).toEqual(['GEN.1']);
    await repo.completeStep('plan', plan.id, 'GEN.2', all);
    expect(await repo.completedCount('plan', plan.id)).toBe(2);
    expect(await repo.get('plan', plan.id)).toMatchObject({ status: 'active' });
    await db.closeAsync();
  });

  it('conteúdos salvos: salvar, remover, salvar de novo; separado de iniciar', async () => {
    const db = await open();
    const repo = createContentRepository(db, 'guest');
    await repo.save('study', 'estudo-a-luz-em-joao');
    await repo.save('study', 'estudo-a-luz-em-joao');
    await repo.save('devotional', 'dev-004-crescer-na-graca');
    expect(await repo.listSaved()).toHaveLength(2);
    expect(await repo.get('study', 'estudo-a-luz-em-joao')).toBeNull();
    await repo.unsave('study', 'estudo-a-luz-em-joao');
    expect(await repo.isSaved('study', 'estudo-a-luz-em-joao')).toBe(false);
    await repo.save('study', 'estudo-a-luz-em-joao');
    expect(await repo.isSaved('study', 'estudo-a-luz-em-joao')).toBe(true);
    expect(await db.getFirstAsync('SELECT count(*) AS n FROM saved_content')).toEqual({ n: 2 });
    await db.closeAsync();
  });

  it('isolamento por identidade', async () => {
    const db = await open();
    await createOwnerRepository(db).activate({ id: 'conta-x', kind: 'account' });
    const guest = createContentRepository(db, 'guest');
    const other = createContentRepository(db, 'conta-x');
    await guest.start('journey', J1, CATALOG_VERSION, null);
    await guest.save('journey', J1);
    expect(await other.list()).toEqual([]);
    expect(await other.listSaved()).toEqual([]);
    expect(await other.primaryJourney()).toBeNull();
    await db.closeAsync();
  });

  it('ler um devocional pelo catálogo não marca o devocional diário', async () => {
    const db = await open();
    const repo = createContentRepository(db, 'guest');
    await repo.start('devotional', 'dev-004-crescer-na-graca', '2026.11.1', null);
    await repo.completeStep('devotional', 'dev-004-crescer-na-graca', 'leitura', ['leitura']);
    expect(await createDevotionalRepository(db, 'guest').completedCount()).toBe(0);
    await db.closeAsync();
  });

  it('a migração v4 → v5 preserva sessões do devocional', async () => {
    const db = openNodeDatabase(file);
    for (const m of migrations.filter((x) => x.version <= 4)) await db.execAsync(m.sql + `PRAGMA user_version = ${m.version};`);
    await createDevotionalRepository(db, 'guest').open('2026-11-29', 'dev-004-crescer-na-graca', '2026.11.1');
    expect(await migrateUserDatabase(db)).toBe(LATEST_USER_DB_VERSION);
    expect(await createDevotionalRepository(db, 'guest').get('2026-11-29')).not.toBeNull();
    await db.closeAsync();
  });
});

it('getGuided encontra o conteúdo pelo id', () => {
  expect(getGuided(J1)?.steps).toHaveLength(3);
});
