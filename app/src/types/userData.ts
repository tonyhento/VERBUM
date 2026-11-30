import type { HighlightColor } from '@/theme';

import type { BookCode } from './bible';

/** Edição bíblica em uso (identificador gravado em todos os dados pessoais). */
export const TRANSLATION_ID = 'BLIVRE-2018';

/** Intervalo contínuo de versículos num capítulo (D-030). */
export interface VerseRange {
  book: BookCode;
  chapter: number;
  verseStart: number;
  verseEnd: number;
}

export interface HighlightRecord {
  id: string;
  book: BookCode;
  chapter: number;
  verse: number;
  color: HighlightColor;
  updatedAt: string;
}

export interface FavoriteRecord {
  id: string;
  book: BookCode;
  chapter: number;
  verse: number;
  createdAt: string;
}

export interface NoteRecord extends VerseRange {
  id: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChapterAnnotations {
  highlights: Map<number, HighlightColor>;
  favorites: Set<number>;
  notes: NoteRecord[];
}

/** Categoria de um registro do Diário (D-048). */
export type JournalCategory = 'reflection' | 'prayer' | 'verse' | 'gratitude' | 'free';

/** Passagem citada num registro: referência, edição e texto congelado. */
export type JournalRef = VerseRange & { translationId: string; quotedText: string };

export interface JournalEntry {
  id: string;
  /** Vaga da origem (reflexão ou oração do devocional/etapa); não muda ao editar (D-048). */
  kind: 'reflection' | 'prayer';
  /** Classificação visível e editável. */
  category: JournalCategory;
  title: string | null;
  body: string;
  /** Data do registro (AAAA-MM-DD, local). */
  entryDate: string;
  /** Aumenta a cada edição (preparação para sincronização, D-052). */
  revision: number;
  source: 'bible' | 'free' | 'devotional' | 'plan';
  /** Origem do registro, ex.: "<devocional>@<data>" (D-040). */
  sourceRef: string | null;
  createdAt: string;
  updatedAt: string;
  refs: JournalRef[];
}

export interface ReadingPosition {
  book: BookCode;
  chapter: number;
  verse: number;
  updatedAt: string;
}

export interface ChapterVisit {
  book: BookCode;
  chapter: number;
  firstOpenedAt: string;
  lastOpenedAt: string;
  openCount: number;
}
