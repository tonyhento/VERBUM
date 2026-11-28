import type { Book } from '@/types/bible';
import { normalizeForSearch } from '@/utils/text';

import { BOOKS, findBookByAlias } from './books';

/** Referência interpretada a partir do que foi digitado (D-035). */
export interface ReferenceQuery {
  book: Book;
  chapter?: number;
  verseStart?: number;
  verseEnd?: number;
}

/**
 * Interpreta referências como "Jo 3:16", "joão 3 16", "Gn 41.5",
 * "1 Co 13:4-7", "Salmos 23" ou apenas o livro ("Jó").
 * Abreviações seguem D-026: "Jo" = João, "Jó"/"job" = Jó, "Jn" = Jonas.
 * Não valida o número de versículos (isso depende do banco); valida o capítulo.
 */
export function parseReference(input: string): ReferenceQuery | null {
  const parsed = parse(input);
  return parsed && !parsed.invalid ? parsed.query : null;
}

/** Livro citado com capítulo ou intervalo impossível (ex.: "Gênesis 51"), para orientar o usuário. */
export function invalidReferenceBook(input: string): Book | null {
  const parsed = parse(input);
  return parsed?.invalid ? parsed.query.book : null;
}

function parse(input: string): { query: ReferenceQuery; invalid: boolean } | null {
  const value = input.trim().replace(/\s+/g, ' ');
  if (!value) return null;
  const match = value.match(
    /^((?:[1-3]\s?)?[\p{L}][\p{L}.\s]*?)\.?\s*(?:(\d{1,3})(?:\s*[:.,]\s*|\s+)?(\d{1,3})?(?:\s*[-–]\s*(\d{1,3}))?)?$/u,
  );
  if (!match) return null;
  const [, bookPart = '', chapter, verseStart, verseEnd] = match;
  const book = findBookByAlias(bookPart.replace(/\./g, '')) ?? findBookByName(bookPart);
  if (!book) return null;
  if (!chapter) return { query: { book }, invalid: false };
  const ch = Number(chapter);
  if (ch < 1 || ch > book.chapters) return { query: { book }, invalid: true };
  if (!verseStart) return { query: { book, chapter: ch }, invalid: false };
  const start = Number(verseStart);
  const end = verseEnd ? Number(verseEnd) : start;
  if (start < 1 || end < start) return { query: { book, chapter: ch }, invalid: true };
  return { query: { book, chapter: ch, verseStart: start, verseEnd: end }, invalid: false };
}

function findBookByName(input: string): Book | undefined {
  const target = normalizeForSearch(input).replace(/[\s.]/g, '');
  return BOOKS.find((b) => normalizeForSearch(b.name).replace(/\s/g, '') === target);
}

/**
 * Livros cujo nome ou abreviação começam pelo texto digitado, sem acentos.
 * A correspondência exata (ex.: "jo" → João) vem primeiro; depois, a ordem canônica.
 */
export function searchBooks(input: string, limit = 6): Book[] {
  const target = normalizeForSearch(input).replace(/[\s.]/g, '');
  if (!target || /\d$/.test(target) || target.length > 30) return [];
  const exact = findBookByAlias(input);
  const matches = BOOKS.filter((book) => {
    const name = normalizeForSearch(book.name).replace(/\s/g, '');
    return name.startsWith(target) || book.aliases.some((a) => normalizeForSearch(a).startsWith(target));
  });
  const ordered = exact ? [exact, ...matches.filter((b) => b.code !== exact.code)] : matches;
  return ordered.slice(0, limit);
}

