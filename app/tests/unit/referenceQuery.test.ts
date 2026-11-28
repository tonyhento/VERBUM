import { parseReference, searchBooks } from '@/features/bible/referenceQuery';

const ref = (input: string) => {
  const r = parseReference(input);
  return r && { book: r.book.code, chapter: r.chapter, verseStart: r.verseStart, verseEnd: r.verseEnd };
};

describe('interpretação de referências (D-035)', () => {
  it.each([
    ['Jo 3:16', { book: 'JHN', chapter: 3, verseStart: 16, verseEnd: 16 }],
    ['joão 3 16', { book: 'JHN', chapter: 3, verseStart: 16, verseEnd: 16 }],
    ['João 3.16', { book: 'JHN', chapter: 3, verseStart: 16, verseEnd: 16 }],
    ['Gênesis 41:5', { book: 'GEN', chapter: 41, verseStart: 5, verseEnd: 5 }],
    ['genesis 41:5', { book: 'GEN', chapter: 41, verseStart: 5, verseEnd: 5 }],
    ['Gn 41.5', { book: 'GEN', chapter: 41, verseStart: 5, verseEnd: 5 }],
    ['1 Co 13:4-7', { book: '1CO', chapter: 13, verseStart: 4, verseEnd: 7 }],
    ['1Co 13:4–7', { book: '1CO', chapter: 13, verseStart: 4, verseEnd: 7 }],
    ['1 João 4:8', { book: '1JN', chapter: 4, verseStart: 8, verseEnd: 8 }],
    ['Salmos 23', { book: 'PSA', chapter: 23, verseStart: undefined, verseEnd: undefined }],
    ['Sl 23', { book: 'PSA', chapter: 23, verseStart: undefined, verseEnd: undefined }],
    ['Jó 1:1', { book: 'JOB', chapter: 1, verseStart: 1, verseEnd: 1 }],
    ['job 1', { book: 'JOB', chapter: 1, verseStart: undefined, verseEnd: undefined }],
    ['Jn 2', { book: 'JON', chapter: 2, verseStart: undefined, verseEnd: undefined }],
    ['Jonas', { book: 'JON', chapter: undefined, verseStart: undefined, verseEnd: undefined }],
    ['Gn. 1', { book: 'GEN', chapter: 1, verseStart: undefined, verseEnd: undefined }],
  ])('%s', (input, expected) => {
    expect(ref(input)).toEqual(expected);
  });

  it('distingue Jó, João e Jonas pelas abreviações', () => {
    expect(ref('Jo')?.book).toBe('JHN');
    expect(ref('Jó')?.book).toBe('JOB');
    expect(ref('Jonas')?.book).toBe('JON');
  });

  it('não confunde texto com referência', () => {
    expect(parseReference('graça')).toBeNull();
    expect(parseReference('Graca')).toBeNull();
    expect(parseReference('amor de Deus')).toBeNull();
    expect(parseReference('')).toBeNull();
  });

  it('rejeita capítulo inexistente e intervalo invertido', () => {
    expect(parseReference('Gênesis 51')).toBeNull();
    expect(parseReference('Obadias 2')).toBeNull();
    expect(parseReference('João 3:18-16')).toBeNull();
  });
});

describe('busca de livros', () => {
  it('encontra pelo começo do nome, sem acentos, com a abreviação exata primeiro', () => {
    const jo = searchBooks('Jo').map((b) => b.code);
    expect(jo[0]).toBe('JHN');
    expect(jo).toEqual(expect.arrayContaining(['JOB', 'JON', 'JOS', 'JOL']));
    expect(searchBooks('gene').map((b) => b.code)).toEqual(['GEN']);
    expect(searchBooks('jó')[0]?.code).toBe('JOB');
    expect(searchBooks('Exo')[0]?.code).toBe('EXO');
  });

  it('não sugere livros para entradas vazias ou com capítulo', () => {
    expect(searchBooks('')).toEqual([]);
    expect(searchBooks('João 3')).toEqual([]);
  });
});
