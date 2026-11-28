/**
 * @jest-environment node
 */
import { resolve } from 'node:path';

import { BOOKS } from '@/features/bible/books';
import { nextChapter, previousChapter } from '@/features/bible/navigation';
import { stripEditorialBrackets } from '@/features/bible/verseText';
import { createBibleRepository } from '@/repositories/bibleRepository';

import { openNodeDatabase } from '../helpers/nodeSqlite';

const db = openNodeDatabase(resolve(__dirname, '../../assets/db/bible-blivre-2018.db'), {
  readOnly: true,
});
const bible = createBibleRepository(db);
afterAll(() => db.closeAsync());

describe('critério de aceitação: os 66 livros', () => {
  it('primeiro e último capítulo de cada livro abrem completos, sem texto vazio nem colchetes', async () => {
    for (const book of BOOKS) {
      for (const chapter of new Set([1, book.chapters])) {
        const verses = await bible.getChapter(book.code, chapter);
        const count = await bible.getVerseCount(book.code, chapter);
        expect(verses.length).toBe(count);
        expect(verses.length).toBeGreaterThan(0);
        expect(verses.map((v) => v.verse)).toEqual(Array.from({ length: count }, (_, i) => i + 1));
        for (const v of verses) {
          const shown = stripEditorialBrackets(v.text);
          expect(shown.trim().length).toBeGreaterThan(0);
          expect(shown).not.toMatch(/[[\]]/);
        }
      }
    }
  });

  it('a navegação anterior/próximo percorre os 1.189 capítulos em ordem canônica', () => {
    let location: { book: string; chapter: number } | null = { book: 'GEN', chapter: 1 };
    let steps = 1;
    while (location) {
      const next = nextChapter(location);
      if (next) expect(previousChapter(next)).toEqual(location);
      location = next;
      if (location) steps++;
    }
    expect(steps).toBe(1189);
    expect(previousChapter({ book: 'GEN', chapter: 1 })).toBeNull();
  });
});
