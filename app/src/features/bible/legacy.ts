import type { VerseRef } from '@/types/bible';

import { fromPrototypeCode } from './books';

/** Identificadores especiais do protótipo web para três capítulos. */
export const LEGACY_PASSAGE_IDS: Readonly<Record<string, { book: string; chapter: number }>> = {
  salmo23: { book: 'PSA', chapter: 23 },
  joao1: { book: 'JHN', chapter: 1 },
  mateus6: { book: 'MAT', chapter: 6 },
};

export interface LegacyChapterRef {
  book: string;
  chapter: number;
  verse?: number;
}

/**
 * Converte identificadores do protótipo web para a referência canônica.
 * Aceita capítulo ("JOH-3", "salmo23") e versículo ("JOH-3/16", "salmo23/1"),
 * formatos usados em grifos, passagens salvas e rascunhos do protótipo.
 */
export function fromPrototypeId(id: string): LegacyChapterRef | null {
  const [chapterPart, versePart] = id.split('/');
  if (!chapterPart) return null;
  let book: string | undefined;
  let chapter: number | undefined;
  const special = LEGACY_PASSAGE_IDS[chapterPart];
  if (special) {
    ({ book, chapter } = special);
  } else {
    const match = /^([A-Z0-9]{3})-([1-9]\d*)$/.exec(chapterPart);
    if (!match) return null;
    const meta = fromPrototypeCode(match[1]!);
    if (!meta) return null;
    book = meta.code;
    chapter = Number(match[2]);
    if (chapter > meta.chapters) return null;
  }
  if (versePart === undefined) return { book, chapter };
  if (!/^[1-9]\d*$/.test(versePart)) return null;
  return { book, chapter, verse: Number(versePart) } satisfies VerseRef;
}
