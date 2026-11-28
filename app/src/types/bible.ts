/** Código USFM de 3 caracteres (ex.: 'GEN', 'JHN'). */
export type BookCode = string;

export type Testament = 'OT' | 'NT';

export interface Book {
  code: BookCode;
  /** Código usado no protótipo web, quando diferente do USFM (ex.: 'JOH'). */
  prototypeCode: string;
  ordinal: number;
  name: string;
  abbrev: string;
  testament: Testament;
  chapters: number;
  aliases: string[];
}

/** Referência canônica a um versículo. Forma textual: 'GEN.41.5'. */
export interface VerseRef {
  book: BookCode;
  chapter: number;
  verse: number;
}

export interface Verse extends VerseRef {
  id: number;
  /** Texto da fonte, ainda com os colchetes editoriais. */
  text: string;
}

export interface BibleMeta {
  translationId: string;
  translationName: string;
  edition: string;
  books: number;
  chapters: number;
  verses: number;
  sourceSha256: string;
  licenseStatus: string;
}

export interface ChapterInfo {
  book: BookCode;
  chapter: number;
  verseCount: number;
}
