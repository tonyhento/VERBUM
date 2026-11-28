import type { SQLiteDatabase } from 'expo-sqlite';

import { getBook } from '@/features/bible/books';
import type { BibleMeta, Book, Verse, VerseRef } from '@/types/bible';

/** Leitura do banco bíblico. Componentes nunca fazem SQL diretamente. */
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
      const rows = await db.getAllAsync<
        Omit<Book, 'aliases' | 'prototypeCode'> & { aliases: string }
      >(
        'SELECT code, ordinal, name, abbrev, testament, chapters, aliases FROM books ORDER BY ordinal',
      );
      return rows.map((row) => ({
        ...row,
        prototypeCode: getBook(row.code)?.prototypeCode ?? row.code,
        aliases: row.aliases.split(','),
      }));
    },

    async getVerse(ref: VerseRef): Promise<Verse | null> {
      return db.getFirstAsync<Verse>(
        'SELECT id, book, chapter, verse, text FROM verses WHERE book = ? AND chapter = ? AND verse = ?',
        [ref.book, ref.chapter, ref.verse],
      );
    },

    async getChapter(book: string, chapter: number): Promise<Verse[]> {
      return db.getAllAsync<Verse>(
        'SELECT id, book, chapter, verse, text FROM verses WHERE book = ? AND chapter = ? ORDER BY verse',
        [book, chapter],
      );
    },
  };
}

export type BibleRepository = ReturnType<typeof createBibleRepository>;
