/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

import { getBook } from '@/features/bible/books';
import {
  CATALOG_VERSION,
  GUIDED,
  JOURNEYS,
  PLANS,
  STUDIES,
  contentSteps,
  planChapters,
  searchCatalog,
} from '@/features/explore/catalog';

import { openNodeDatabase } from '../helpers/nodeSqlite';

const raw = readFileSync(join(__dirname, '..', '..', '..', 'prototype', 'dist', 'app.js'), 'utf8');
const grab = (name: string) =>
  vm.runInNewContext(raw.match(new RegExp(`const ${name} ?= ?(\\[[\\s\\S]*?\\n\\]);`))![1]!) as unknown[];
const prototypePlans = grab('plans') as { title: string; category: string; description: string; lessons: string[]; guidance?: string[] }[];
const prototypeQuestions = grab('reflections') as string[][];

describe('catálogo de Explorar (4.1)', () => {
  it('tem as 3 jornadas, os 2 estudos e o plano anual do protótipo', () => {
    expect(JOURNEYS.map((j) => j.title)).toEqual(['Primeiros passos na fé', 'Descanso para a alma', 'Conhecendo Jesus']);
    expect(STUDIES.map((s) => s.title)).toEqual(['A luz em João', 'Como ler a Bíblia']);
    expect(PLANS.map((p) => p.title)).toEqual(['Bíblia em um ano']);
    expect(CATALOG_VERSION).toBe('2026.11.1');
  });

  it('preserva títulos, descrições, lições, perguntas e orientações sem alteração', () => {
    prototypePlans.forEach((p, i) => {
      const item = GUIDED[i]!;
      expect(item.title).toBe(p.title);
      expect(item.description).toBe(p.description);
      expect(item.steps.map((s) => s.title)).toEqual(p.lessons);
      expect(item.steps.map((s) => s.question)).toEqual(prototypeQuestions[i]);
      expect(item.steps.map((s) => s.explanation)).toEqual(p.guidance ?? p.lessons.map(() => null));
    });
  });

  it('identificadores estáveis e únicos; nada inventado (objetivo, oração, introdução)', () => {
    const ids = GUIDED.flatMap((c) => [c.id, ...c.steps.map((s) => s.id)]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of GUIDED) {
      expect(c.id).toMatch(/^(jornada|estudo)-[a-z0-9-]+$/);
      expect(c.goal).toBeNull();
      expect(c.review.status).toBe('prototype');
      for (const s of c.steps) {
        expect(s.prayer).toBeNull();
        expect(s.intro).toBeNull();
      }
    }
  });

  it('todas as passagens existem no banco bíblico', async () => {
    const db = openNodeDatabase(join(__dirname, '..', '..', 'assets', 'db', 'bible-blivre-2018.db'), { readOnly: true });
    for (const c of GUIDED) {
      for (const s of c.steps) {
        const row = await db.getFirstAsync<{ n: number }>('SELECT verse_count AS n FROM chapters WHERE book = ? AND chapter = ?', [
          s.passage.book,
          s.passage.chapter,
        ]);
        expect(row).not.toBeNull();
        expect(s.passage.verseEnd).toBeLessThanOrEqual(row!.n);
        if (s.passage.wholeChapter) expect(s.passage.verseEnd).toBe(row!.n);
      }
    }
    await db.closeAsync();
  });

  it('plano anual: 365 dias, 1.189 capítulos únicos na ordem canônica, 3 a 4 por dia', async () => {
    const plan = PLANS[0]!;
    expect(plan.days).toHaveLength(365);
    expect(plan.days.map((d) => d.day)).toEqual(Array.from({ length: 365 }, (_, i) => i + 1));
    const chapters = planChapters(plan);
    expect(chapters).toHaveLength(1189);
    expect(new Set(chapters).size).toBe(1189);
    for (const d of plan.days) {
      expect(d.chapters.length).toBeGreaterThanOrEqual(3);
      expect(d.chapters.length).toBeLessThanOrEqual(4);
    }
    expect(chapters[0]).toBe('GEN.1');
    expect(chapters.at(-1)).toBe('REV.22');
    for (const c of chapters) {
      const [book, chapter] = c.split('.');
      expect(Number(chapter)).toBeLessThanOrEqual(getBook(book!)!.chapters);
    }
    expect(contentSteps('plan', plan.id)).toEqual(chapters);
  });
});

describe('busca de Explorar (4.6)', () => {
  it('encontra por título, descrição, categoria, livro e tema, sem acento', () => {
    expect(searchCatalog('jesus').journey.map((j) => j.title)).toEqual(
      expect.arrayContaining(['Primeiros passos na fé', 'Conhecendo Jesus']),
    );
    expect(searchCatalog('Marcos').journey.map((j) => j.title)).toEqual(['Conhecendo Jesus']);
    expect(searchCatalog('estudos').study).toHaveLength(2);
    expect(searchCatalog('biblia em um ano').plan).toHaveLength(1);
    expect(searchCatalog('graca').devotional.map((d) => d.title)).toEqual(expect.arrayContaining(['Crescer na graça']));
    expect(searchCatalog('Neemias').study.map((s) => s.title)).toEqual(['Como ler a Bíblia']);
  });

  it('sem termos ou sem resultados devolve listas vazias', () => {
    const none = searchCatalog('xyzwq');
    expect(Object.values(none).every((l) => l.length === 0)).toBe(true);
    expect(Object.values(searchCatalog(' ')).every((l) => l.length === 0)).toBe(true);
  });
});
