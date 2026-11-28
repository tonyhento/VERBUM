import { BOOKS, findBookByAlias, fromPrototypeCode, getBook } from '@/features/bible/books';

describe('livros da Bíblia', () => {
  it('tem os 66 livros do cânon, 39 no AT e 27 no NT, 1.189 capítulos', () => {
    expect(BOOKS).toHaveLength(66);
    expect(BOOKS.filter((b) => b.testament === 'OT')).toHaveLength(39);
    expect(BOOKS.filter((b) => b.testament === 'NT')).toHaveLength(27);
    expect(BOOKS.reduce((sum, b) => sum + b.chapters, 0)).toBe(1189);
  });

  it('usa códigos USFM únicos e ordinais sequenciais', () => {
    expect(new Set(BOOKS.map((b) => b.code)).size).toBe(66);
    BOOKS.forEach((b, i) => expect(b.ordinal).toBe(i + 1));
    expect(getBook('JHN')?.name).toBe('João');
    expect(getBook('JOH')).toBeUndefined();
  });

  it('converte os códigos do protótipo para USFM', () => {
    expect(fromPrototypeCode('JOH')?.code).toBe('JHN');
    expect(fromPrototypeCode('SOL')?.code).toBe('SNG');
    expect(fromPrototypeCode('MAR')?.code).toBe('MRK');
    expect(fromPrototypeCode('GEN')?.code).toBe('GEN');
  });

  it('não tem aliases repetidos entre livros', () => {
    const seen = new Map<string, string>();
    for (const book of BOOKS) {
      for (const alias of book.aliases) {
        expect(seen.get(alias) ?? book.code).toBe(book.code);
        seen.set(alias, book.code);
      }
    }
  });

  it('distingue Jó de João', () => {
    expect(findBookByAlias('Jó')?.code).toBe('JOB');
    expect(findBookByAlias('jo')?.code).toBe('JHN');
    expect(findBookByAlias('João')?.code).toBe('JHN');
    expect(findBookByAlias('Sl')?.code).toBe('PSA');
    expect(findBookByAlias('1 Coríntios')?.code).toBe('1CO');
    expect(findBookByAlias('xyz')).toBeUndefined();
  });
});
