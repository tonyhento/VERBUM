import type { Href } from 'expo-router';

import { BOOKS, getBook } from './books';

export interface ChapterLocation {
  book: string;
  chapter: number;
}

/** Capítulo seguinte, atravessando para o próximo livro quando necessário. */
export function nextChapter({ book, chapter }: ChapterLocation): ChapterLocation | null {
  const meta = getBook(book);
  if (!meta) return null;
  if (chapter < meta.chapters) return { book, chapter: chapter + 1 };
  const next = BOOKS[meta.ordinal]; // ordinal é 1-based → índice do próximo livro
  return next ? { book: next.code, chapter: 1 } : null;
}

/** Capítulo anterior, atravessando para o livro anterior quando necessário. */
export function previousChapter({ book, chapter }: ChapterLocation): ChapterLocation | null {
  const meta = getBook(book);
  if (!meta) return null;
  if (chapter > 1) return { book, chapter: chapter - 1 };
  const previous = BOOKS[meta.ordinal - 2];
  return previous ? { book: previous.code, chapter: previous.chapters } : null;
}

/** Caminho da rota do leitor; `verse` posiciona e destaca o versículo. */
export function readerHref(book: string, chapter: number, verse?: number): Href {
  return (
    verse ? `/leitura/${book}/${chapter}?verse=${verse}` : `/leitura/${book}/${chapter}`
  ) as Href;
}

/** Rotas da experiência bíblica (D-034). */
export const bibleRoutes = {
  library: '/biblia' as Href,
  search: '/busca' as Href,
  favorites: '/favoritos' as Href,
  highlights: '/grifos' as Href,
  notes: '/anotacoes' as Href,
  book: (code: string) => `/livro/${code}` as Href,
  journalEntry: (id: string) => `/registro/${id}` as Href,
};
