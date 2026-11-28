import type { SQLiteDatabase } from 'expo-sqlite';

import { buildFtsQuery } from '@/features/bible/search';
import type { BibleMeta, Book, ChapterInfo, Verse, VerseRef } from '@/types/bible';

type BookRow = Omit<Book, 'aliases' | 'prototypeCode'> & { legacy_code: string };

const toBook = (row: BookRow, aliases: string[]): Book => ({
  code: row.code,
  prototypeCode: row.legacy_code,
  ordinal: row.ordinal,
  name: row.name,
  abbrev: row.abbrev,
  testament: row.testament,
  chapters: row.chapters,
  aliases,
});

/** Leitura do banco bíblico. Telas e componentes nunca fazem SQL diretamente. */
export function createBibleRepository(db: SQLiteDatabase) {
  return {
    async getMeta(): Promise<BibleMeta> {
      const rows = await db.getAllAsync<{ key: string; value: string }>(
        'SELECT key, value FROM meta',
      );
      const meta = Object.fromEntries(rows.map((row) => [row.key, row.value]));
      return {
        translationId: meta.translation_id ?? '',
        translationName: meta.translation_name ?? '',
        edition: meta.translation_edition ?? '',
        books: Number(meta.books),
        chapters: Number(meta.chapters),
        verses: Number(meta.verses),
        sourceSha256: meta.source_sha256 ?? '',
        licenseStatus: meta.license_status ?? '',
      };
    },

    async getBooks(): Promise<Book[]> {
      const [rows, aliases] = await Promise.all([
        db.getAllAsync<BookRow>(
          'SELECT code, ordinal, name, abbrev, testament, chapters, legacy_code FROM books ORDER BY ordinal',
        ),
        db.getAllAsync<{ alias: string; book: string }>('SELECT alias, book FROM book_aliases'),
      ]);
      return rows.map((row) =>
        toBook(
          row,
          aliases.filter((a) => a.book === row.code).map((a) => a.alias),
        ),
      );
    },

    /** Resolve o nome ou abreviação digitado: forma exata primeiro ("jó"), depois sem acento ("jo"). */
    async findBookByAlias(input: string): Promise<string | null> {
      const exact = input.trim().toLocaleLowerCase('pt-BR').replace(/\s+/g, '');
      const plain = exact.normalize('NFD').replace(/\p{M}/gu, '');
      const row = await db.getFirstAsync<{ book: string }>(
        `SELECT book FROM book_aliases WHERE alias = ?
         UNION ALL SELECT book FROM book_aliases WHERE alias = ? LIMIT 1`,
        [exact, plain],
      );
      return row?.book ?? null;
    },

    async getChapters(book: string): Promise<ChapterInfo[]> {
      return db.getAllAsync<ChapterInfo>(
        'SELECT book, chapter, verse_count AS verseCount FROM chapters WHERE book = ? ORDER BY chapter',
        [book],
      );
    },

    async getChapter(book: string, chapter: number): Promise<Verse[]> {
      return db.getAllAsync<Verse>(
        'SELECT id, book, chapter, verse, text FROM verses WHERE book = ? AND chapter = ? ORDER BY verse',
        [book, chapter],
      );
    },

    async getVerseCount(book: string, chapter: number): Promise<number> {
      const row = await db.getFirstAsync<{ n: number }>(
        'SELECT verse_count AS n FROM chapters WHERE book = ? AND chapter = ?',
        [book, chapter],
      );
      return row?.n ?? 0;
    },

    /** Versículos de um intervalo contínuo, em ordem. */
    async getVerseRange(
      book: string,
      chapter: number,
      start: number,
      end: number,
    ): Promise<Verse[]> {
      return db.getAllAsync<Verse>(
        `SELECT id, book, chapter, verse, text FROM verses
         WHERE book = ? AND chapter = ? AND verse BETWEEN ? AND ? ORDER BY verse`,
        [book, chapter, start, end],
      );
    },

    async getVerse(ref: VerseRef): Promise<Verse | null> {
      return db.getFirstAsync<Verse>(
        'SELECT id, book, chapter, verse, text FROM verses WHERE book = ? AND chapter = ? AND verse = ?',
        [ref.book, ref.chapter, ref.verse],
      );
    },

    /** Busca textual offline (FTS5), com ou sem acentos, em ordem canônica. */
    async searchVerses(input: string, limit = 30, offset = 0): Promise<Verse[]> {
      const query = buildFtsQuery(input);
      if (!query) return [];
      return db.getAllAsync<Verse>(
        `SELECT v.id, v.book, v.chapter, v.verse, v.text
         FROM verses_fts f JOIN verses v ON v.id = f.rowid
         WHERE verses_fts MATCH ?
         ORDER BY v.id
         LIMIT ? OFFSET ?`,
        [query, limit, offset],
      );
    },

    async countSearchResults(input: string): Promise<number> {
      const query = buildFtsQuery(input);
      if (!query) return 0;
      const row = await db.getFirstAsync<{ n: number }>(
        'SELECT count(*) AS n FROM verses_fts WHERE verses_fts MATCH ?',
        [query],
      );
      return row?.n ?? 0;
    },
  };
}

export type BibleRepository = ReturnType<typeof createBibleRepository>;
