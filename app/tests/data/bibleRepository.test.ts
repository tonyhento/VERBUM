/**
 * @jest-environment node
 */
import { resolve } from 'node:path';

import { createBibleRepository } from '@/repositories/bibleRepository';

import { openNodeDatabase } from '../helpers/nodeSqlite';

const db = openNodeDatabase(resolve(__dirname, '../../assets/db/bible-blivre-2018.db'), {
  readOnly: true,
});
const bible = createBibleRepository(db);

afterAll(() => db.closeAsync());

describe('consultas ao banco bíblico (repositório real)', () => {
  it('lê os metadados com origem e pendência de licença', async () => {
    const meta = await bible.getMeta();
    expect(meta).toMatchObject({
      translationId: 'BLIVRE-2018',
      books: 66,
      chapters: 1189,
      verses: 31102,
    });
    expect(meta.licenseStatus).toContain('pendente');
  });

  it('lista os 66 livros com código anterior preservado', async () => {
    const books = await bible.getBooks();
    expect(books).toHaveLength(66);
    expect(books[0]).toMatchObject({ code: 'GEN', name: 'Gênesis', chapters: 50 });
    expect(books.find((b) => b.code === 'JHN')?.prototypeCode).toBe('JOH');
  });

  it('resolve abreviações e a ambiguidade Jó × João', async () => {
    expect(await bible.findBookByAlias('Jó')).toBe('JOB');
    expect(await bible.findBookByAlias('jo')).toBe('JHN');
    expect(await bible.findBookByAlias('João')).toBe('JHN');
    expect(await bible.findBookByAlias('Jn')).toBe('JON');
    expect(await bible.findBookByAlias('1 coríntios')).toBe('1CO');
    expect(await bible.findBookByAlias('xyz')).toBeNull();
  });

  it('lista capítulos e lê um capítulo completo em ordem', async () => {
    const chapters = await bible.getChapters('PSA');
    expect(chapters).toHaveLength(150);
    expect(chapters[22]).toEqual({ book: 'PSA', chapter: 23, verseCount: 6 });
    const psalm = await bible.getChapter('PSA', 23);
    expect(psalm.map((v) => v.verse)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('lê um versículo pela referência canônica', async () => {
    const verse = await bible.getVerse({ book: 'GEN', chapter: 41, verse: 5 });
    expect(verse?.text).toMatch(/^Dormiu de novo, e sonhou a segunda vez/);
    expect(await bible.getVerse({ book: 'GEN', chapter: 41, verse: 999 })).toBeNull();
  });

  it('busca offline com e sem acentos, com o mesmo resultado', async () => {
    const withAccent = await bible.countSearchResults('graça');
    const without = await bible.countSearchResults('GRACA');
    expect(withAccent).toBeGreaterThan(100);
    expect(without).toBe(withAccent);
  });

  it('combina palavras e devolve em ordem canônica', async () => {
    const results = await bible.searchVerses('senhor meu pastor', 10);
    expect(results.some((v) => v.book === 'PSA' && v.chapter === 23 && v.verse === 1)).toBe(true);
    const ids = results.map((v) => v.id);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
  });

  it('frase exata entre aspas e paginação sem repetição', async () => {
    const phrase = await bible.searchVerses('"Deus amou ao mundo"', 30);
    expect(phrase.map((v) => `${v.book} ${v.chapter}:${v.verse}`)).toContain('JHN 3:16');
    // Sem aspas, a ordem das palavras não importa; com aspas, importa.
    expect(await bible.countSearchResults('mundo amou')).toBeGreaterThan(0);
    expect(await bible.countSearchResults('"mundo amou"')).toBe(0);
    const first = await bible.searchVerses('amor', 30, 0);
    const second = await bible.searchVerses('amor', 30, 30);
    expect(first).toHaveLength(30);
    expect(second).toHaveLength(30);
    expect(second[0]!.id).toBeGreaterThan(first.at(-1)!.id);
  });

  it('não quebra com entradas estranhas', async () => {
    expect(await bible.searchVerses('"(*')).toEqual([]);
    expect(await bible.searchVerses('amor" OR "')).not.toHaveLength(0);
  });
});
