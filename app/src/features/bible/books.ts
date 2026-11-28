import type { Book, BookCode } from '@/types/bible';
import { normalizeForSearch } from '@/utils/text';

import data from './books.json';

/** Os 66 livros do cânon protestante, em ordem canônica, com códigos USFM. */
export const BOOKS: readonly Book[] = data as Book[];

const byCode = new Map<BookCode, Book>(BOOKS.map((book) => [book.code, book]));
const byPrototypeCode = new Map<string, Book>(BOOKS.map((book) => [book.prototypeCode, book]));

/** Aliases exatos (com acento) têm prioridade: "jó" → Jó, "jo" → João. */
const exactAliases = new Map<string, Book>();
const normalizedAliases = new Map<string, Book>();
for (const book of BOOKS) {
  for (const alias of book.aliases) {
    exactAliases.set(alias.toLocaleLowerCase('pt-BR'), book);
    const normalized = normalizeForSearch(alias).replace(/\s/g, '');
    if (!normalizedAliases.has(normalized)) normalizedAliases.set(normalized, book);
  }
}

export function getBook(code: BookCode): Book | undefined {
  return byCode.get(code);
}

/** Converte códigos do protótipo web (ex.: 'JOH') para USFM ('JHN'). */
export function fromPrototypeCode(code: string): Book | undefined {
  return byPrototypeCode.get(code);
}

/** Encontra um livro pelo nome ou abreviação digitados pelo usuário. */
export function findBookByAlias(input: string): Book | undefined {
  const compact = input.trim().toLocaleLowerCase('pt-BR').replace(/\s+/g, '');
  return (
    exactAliases.get(compact) ??
    normalizedAliases.get(normalizeForSearch(compact).replace(/\s/g, ''))
  );
}
