import type { VerseRef } from '@/types/bible';

import { getBook } from './books';

const CANONICAL = /^([1-3]?[A-Z]{2,3})\.([1-9]\d*)\.([1-9]\d*)$/;

/** 'GEN.41.5' → { book: 'GEN', chapter: 41, verse: 5 }. Retorna null se inválida. */
export function parseCanonicalRef(value: string): VerseRef | null {
  const match = CANONICAL.exec(value);
  if (!match) return null;
  const [, book, chapter, verse] = match as unknown as [string, string, string, string];
  const meta = getBook(book);
  const ref = { book, chapter: Number(chapter), verse: Number(verse) };
  if (!meta || ref.chapter > meta.chapters) return null;
  return ref;
}

/** { book: 'GEN', chapter: 41, verse: 5 } → 'GEN.41.5'. */
export function toCanonicalRef(ref: VerseRef): string {
  return `${ref.book}.${ref.chapter}.${ref.verse}`;
}

/** Referência para leitura humana: 'Gênesis 41:5' (Salmos no singular: 'Salmo 23:1'). */
export function formatRef(ref: VerseRef): string {
  return `${formatChapter(ref.book, ref.chapter)}:${ref.verse}`;
}

/** Nome do livro para exibição: "Salmo" no singular quando há capítulo. */
export function bookLabel(book: string, withChapter = true): string {
  if (book === 'PSA' && withChapter) return 'Salmo';
  return getBook(book)?.name ?? book;
}

/** "João 3" */
export function formatChapter(book: string, chapter: number): string {
  return `${bookLabel(book)} ${chapter}`;
}

/** "João 3:16" ou "João 3:16–18" */
export function formatRange(range: {
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd: number;
}): string {
  const base = `${formatChapter(range.book, range.chapter)}:${range.verseStart}`;
  return range.verseEnd > range.verseStart ? `${base}–${range.verseEnd}` : base;
}
