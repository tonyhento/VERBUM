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

export interface JournalEntry {
  id: string;
  kind: 'reflection' | 'prayer';
  body: string;
  source: 'bible' | 'free' | 'devotional' | 'plan';
  /** Origem do registro, ex.: "<devocional>@<data>" (D-040). */
  sourceRef: string | null;
  createdAt: string;
  updatedAt: string;
  refs: (VerseRange & { translationId: string; quotedText: string })[];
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
