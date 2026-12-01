/**
 * @jest-environment node
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { migrateUserDatabase } from '@/database/migrations';
import { startOfWeek } from '@/features/devotional/week';
import { CATALOG_VERSION, contentSteps, getPlan } from '@/features/explore/catalog';
import { describeActivity } from '@/features/progress/describe';
import {
  bibleProgress,
  dedupeEvents,
  eventsByDay,
  localRangeIso,
  monthGrid,
  percent,
  planDayCompletions,
  summarizeWeek,
} from '@/features/progress/engine';
import { createContentRepository } from '@/repositories/contentRepository';
import { createDevotionalRepository } from '@/repositories/devotionalRepository';
import { createJournalRepository } from '@/repositories/journalRepository';
import { createProgressRepository } from '@/repositories/progressRepository';
import { createReadingRepository } from '@/repositories/readingRepository';

import { openNodeDatabase } from '../helpers/nodeSqlite';

let dir: string;
let file: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'verbum-progress-'));
  file = join(dir, 'user.db');
  jest.useFakeTimers({ advanceTimers: true });
});
afterEach(() => {
  jest.useRealTimers();
  rmSync(dir, { recursive: true, force: true });
});

/** Instante local (fuso do processo) de uma data e hora. */
const at = (date: string, hour = 10) => {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, hour, 0, 0);
};

async function setup() {
  const db = openNodeDatabase(file);
  await migrateUserDatabase(db);
  const repos = {
    reading: createReadingRepository(db, 'guest'),
    devotional: createDevotionalRepository(db, 'guest'),
    content: createContentRepository(db, 'guest'),
    journal: createJournalRepository(db, 'guest'),
    progress: createProgressRepository(db, 'guest'),
  };
  return { db, ...repos };
}

const DEV = 'dev-004-crescer-na-graca';
const JESUS = 'jornada-conhecendo-jesus';
const PLAN = 'plano-biblia-em-um-ano';

describe('motor de progresso (5.5)', () => {
  it('resumo da semana: só ações explícitas, sem duplicar, edição não conta', async () => {
    const r = await setup();
    // Segunda-feira, 23/11/2026.
    jest.setSystemTime(at('2026-11-23'));
    await r.reading.markCompleted('JHN', 1);
    await r.reading.markCompleted('JHN', 1); // marcar de novo não duplica
    await r.reading.recordVisit('JHN', 2); // visitar não é ler
    await r.devotional.open('2026-11-23', DEV, '1');
    await r.devotional.complete('2026-11-23');
    // O mesmo devocional, no mesmo dia, pelo catálogo: conta uma vez.
    await r.content.start('devotional', DEV, CATALOG_VERSION, 'leitura');
    await r.content.completeStep('devotional', DEV, 'leitura', ['leitura']);
    const prayer = await r.journal.create({ category: 'prayer', body: 'Senhor' });

    jest.setSystemTime(at('2026-11-25'));
    const steps = contentSteps('journey', JESUS);
    await r.content.start('journey', JESUS, CATALOG_VERSION, steps[0]!);
    await r.content.completeStep('journey', JESUS, steps[0]!, steps);
    await r.journal.create({ category: 'reflection', body: 'Pensei' });
    await r.journal.update(prayer, { category: 'prayer', body: 'Senhor, obrigado' }); // edição
    await r.reading.markCompleted('JHN', 3);
    await r.reading.unmarkCompleted('JHN', 3); // desmarcado não conta

    jest.setSystemTime(at('2026-11-30')); // semana seguinte
    await r.reading.markCompleted('JHN', 4);

    const week = startOfWeek('2026-11-25');
    expect(week).toBe('2026-11-23');
    const range = localRangeIso('2026-11-23', '2026-11-30');
    const events = await r.progress.eventsBetween(range.from, range.to);
    const summary = summarizeWeek(week, events);
    expect(summary).toMatchObject({
      chaptersRead: 1,
      devotionalsCompleted: 1,
      prayers: 1,
      reflections: 1,
      journeySteps: 1,
      studyLessons: 0,
      planDays: 0,
      activeDays: 2,
    });
    const days = eventsByDay(events);
    expect([...days.keys()].sort()).toEqual(['2026-11-23', '2026-11-25']);
    expect(days.get('2026-11-23')?.filter((e) => e.type === 'devotional')).toHaveLength(1);
    await r.db.closeAsync();
  });

  it('progresso bíblico conta capítulos únicos e nunca passa de 100%', async () => {
    const r = await setup();
    await r.reading.markCompleted('OBA', 1); // Obadias: 1 capítulo
    await r.reading.markCompleted('MAT', 1);
    await r.reading.markCompleted('MAT', 1);
    await r.reading.markCompleted('MAT', 2);
    await r.reading.recordVisit('MAT', 3);
    await r.reading.recordVisit('MAT', 3);
    const p = bibleProgress(await r.progress.completedByBook(), await r.progress.visitsByBook());
    expect(p.total).toBe(1189);
    expect(p.ot.total + p.nt.total).toBe(1189);
    expect(p.ot.total).toBe(929);
    expect(p).toMatchObject({ completed: 3, ot: { completed: 1 }, nt: { completed: 2 }, visited: 1, revisited: 1 });
    expect(p.books.find((b) => b.book === 'OBA')).toMatchObject({ completed: 1, chapters: 1 });
    expect(percent(1, 1)).toBe(100);
    // Valores inválidos são limitados.
    expect(bibleProgress(new Map([['OBA', 7]])).books.find((b) => b.book === 'OBA')?.completed).toBe(1);
    expect(percent(1188, 1189)).toBe(99);
    await r.db.closeAsync();
  });

  it('dia do plano conta quando todos os capítulos do dia estão marcados', async () => {
    const r = await setup();
    const plan = getPlan(PLAN)!;
    const all = contentSteps('plan', PLAN);
    await r.content.start('plan', PLAN, CATALOG_VERSION, all[0]!);
    jest.setSystemTime(at('2026-11-24', 9));
    for (const ch of plan.days[0]!.chapters) await r.content.completeStep('plan', PLAN, ch, all);
    await r.content.completeStep('plan', PLAN, plan.days[1]!.chapters[0]!, all);
    const done = planDayCompletions(plan, await r.progress.planMarks(PLAN));
    expect(done.map((d) => d.day)).toEqual([1]);
    expect(summarizeWeek('2026-11-23', [], done).planDays).toBe(1);
    await r.db.closeAsync();
  });

  it('histórico paginado, do mais recente ao mais antigo, sem texto pessoal', async () => {
    const r = await setup();
    jest.setSystemTime(at('2026-11-20'));
    await r.reading.markCompleted('PSA', 23);
    jest.setSystemTime(at('2026-11-21'));
    const id = await r.journal.create({ category: 'prayer', title: 'Segredo', body: 'Texto íntimo' });
    jest.setSystemTime(at('2026-11-22'));
    await r.devotional.open('2026-11-22', DEV, '1');
    await r.devotional.complete('2026-11-22');

    const page1 = await r.progress.history(2, 0);
    const page2 = await r.progress.history(2, 2);
    expect(page1.map((e) => e.type)).toEqual(['devotional', 'journal']);
    expect(page2.map((e) => e.type)).toEqual(['chapter']);
    const described = page1.map(describeActivity);
    expect(described[0]).toMatchObject({ title: 'Devocional concluído', detail: 'Crescer na graça' });
    expect(described[1]).toMatchObject({ title: 'Registro no Diário', detail: null });
    expect(JSON.stringify(described)).not.toMatch(/Segredo|íntimo/);
    expect(String(described[1]?.href)).toBe(`/registro/${id}`);
    expect(describeActivity(page2[0]!)).toMatchObject({ title: 'Capítulo lido', detail: 'Salmo 23' });
    await r.db.closeAsync();
  });

  it('isolamento: outra identidade não vê nada', async () => {
    const r = await setup();
    await r.reading.markCompleted('JHN', 1);
    await r.journal.create({ category: 'free', body: 'x' });
    const other = createProgressRepository(r.db, 'acc-x');
    expect(await other.history(10, 0)).toEqual([]);
    expect((await other.completedByBook()).size).toBe(0);
    await r.db.closeAsync();
  });
});

describe('calendário', () => {
  it('grade do mês começa na segunda e cobre o mês inteiro', () => {
    const nov = monthGrid(2026, 11); // 1/11/2026 é domingo
    expect(nov[0]).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(nov.flat().filter(Boolean)).toHaveLength(30);
    expect(nov.every((w) => w.length === 7)).toBe(true);
    const feb = monthGrid(2028, 2); // bissexto
    expect(feb.flat().filter(Boolean)).toHaveLength(29);
    expect(monthGrid(2026, 12).flat().filter(Boolean).at(-1)).toBe('2026-12-31');
  });

  it('dedupe mantém eventos distintos', () => {
    const base = { at: '2026-11-23T13:00:00.000Z', date: '2026-11-23' };
    const ev = dedupeEvents([
      { type: 'devotional', id: 'a', devotionalId: 'x', editorialDate: '2026-11-23', via: 'daily', ...base },
      { type: 'devotional', id: 'b', devotionalId: 'x', editorialDate: null, via: 'catalog', ...base },
      { type: 'devotional', id: 'c', devotionalId: 'y', editorialDate: null, via: 'catalog', ...base },
    ]);
    expect(ev.map((e) => e.id)).toEqual(['a', 'c']);
  });
});
