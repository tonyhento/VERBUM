/**
 * @jest-environment node
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

import { getBook } from '@/features/bible/books';
import { CONTENT_VERSION, DEVOTIONALS, devotionalForDate } from '@/features/devotional/content';
import { cycleIndex } from '@/features/devotional/editorialDate';

import data from '../../src/content/devotionals.json';

const root = join(__dirname, '..', '..');
const prototypeFile = join(root, '..', 'prototype', 'dist', 'devotionals.js');
const prototype = vm.runInNewContext(
  readFileSync(prototypeFile, 'utf8').match(/const dailyReadings = (\[[\s\S]*?\n\]);/)![1]!,
) as [string, number, number, string, string][];

describe('conteúdo dos devocionais (3.1)', () => {
  it('tem os 30 devocionais com identificadores estáveis e únicos', () => {
    expect(DEVOTIONALS).toHaveLength(30);
    expect(new Set(DEVOTIONALS.map((d) => d.id)).size).toBe(30);
    DEVOTIONALS.forEach((d, i) => {
      expect(d.order).toBe(i + 1);
      expect(d.id).toMatch(new RegExp(`^dev-${String(i + 1).padStart(3, '0')}-[a-z0-9-]+$`));
    });
    expect(CONTENT_VERSION).toBe('2026.11.1');
  });

  it('preserva título e reflexão do protótipo sem alteração (D-038)', () => {
    DEVOTIONALS.forEach((d, i) => {
      const [, chapter, verse, title, reflection] = prototype[i]!;
      expect(d.title).toBe(title);
      expect(d.reflection).toBe(reflection);
      expect(d.reference.chapter).toBe(chapter);
      expect(d.reference.verse).toBe(verse);
    });
  });

  it('não guarda texto bíblico nem inventa oração, pergunta ou introdução', () => {
    const raw = JSON.stringify(data);
    expect(raw).not.toMatch(/"text"\s*:/);
    for (const d of DEVOTIONALS) {
      expect(d.prayer).toBeNull();
      expect(d.reflectionQuestion).toBeNull();
      expect(d.intro).toBeNull();
      expect(d.review.status).toBe('prototype');
      expect(d.review.pendingFields).toEqual(expect.arrayContaining(['prayer', 'reading']));
    }
  });

  it('referências e trechos de leitura existem (livro canônico, versículo central dentro do trecho)', () => {
    for (const d of DEVOTIONALS) {
      const book = getBook(d.reference.book);
      expect(book).toBeDefined();
      expect(d.reference.chapter).toBeLessThanOrEqual(book!.chapters);
      expect(d.reading.provisional).toBe(true);
      expect(d.reading.verseStart).toBeLessThanOrEqual(d.reference.verse);
      expect(d.reading.verseEnd).toBeGreaterThanOrEqual(d.reference.verse);
      expect(d.reading.verseEnd - d.reading.verseStart).toBeLessThanOrEqual(4);
    }
  });

  it('capas: fixas por devocional, nunca iguais em dias seguidos (inclusive 30 → 1), não só natureza', () => {
    const covers = DEVOTIONALS.map((d) => d.cover);
    covers.forEach((c, i) => expect(c).not.toBe(covers[(i + 1) % covers.length]));
    expect(new Set(covers)).toEqual(new Set(Object.keys(data.covers)));
    expect(
      Math.max(...covers.map((c) => covers.filter((x) => x === c).length)),
    ).toBeLessThanOrEqual(4);
    for (const cover of Object.values(data.covers)) {
      expect(existsSync(join(root, 'assets', 'images', cover.file))).toBe(true);
      expect(cover.alt.length).toBeGreaterThan(10);
    }
  });

  it('registra a procedência do conteúdo com o hash do arquivo de origem', () => {
    expect(data.source.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(data.source.origin).toMatch(/ccel\.org/);
  });
});

describe('associação entre data e devocional (D-012)', () => {
  it('o ciclo começa em 26/11/2026 e é determinístico', () => {
    expect(devotionalForDate('2026-11-26').order).toBe(1);
    expect(devotionalForDate('2026-11-29').order).toBe(4);
    expect(devotionalForDate('2026-11-29').id).toBe(devotionalForDate('2026-11-29').id);
  });

  it('repete a cada 30 dias e atravessa mês e ano', () => {
    expect(devotionalForDate('2026-12-26').order).toBe(1);
    expect(devotionalForDate('2026-11-30').order).toBe(5);
    expect(devotionalForDate('2026-12-01').order).toBe(6);
    expect(devotionalForDate('2026-12-31').order).toBe(6);
    expect(devotionalForDate('2027-01-01').order).toBe(7);
    expect(devotionalForDate('2028-02-29').order).toBe(
      ((cycleIndex('2028-02-29', 30) + 30) % 30) + 1,
    );
  });

  it('datas anteriores ao início também têm devocional', () => {
    expect(devotionalForDate('2026-11-25').order).toBe(30);
    expect(devotionalForDate('2026-10-27').order).toBe(1);
  });

  it('dias seguidos nunca repetem devocional nem capa', () => {
    const start = new Date(Date.UTC(2026, 10, 1));
    for (let i = 0; i < 120; i++) {
      const a = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10);
      const b = new Date(start.getTime() + (i + 1) * 86400000).toISOString().slice(0, 10);
      expect(devotionalForDate(a).id).not.toBe(devotionalForDate(b).id);
      expect(devotionalForDate(a).cover).not.toBe(devotionalForDate(b).cover);
    }
  });
});
