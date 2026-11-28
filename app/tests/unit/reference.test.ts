import { formatRef, parseCanonicalRef, toCanonicalRef } from '@/features/bible/reference';

describe('referências canônicas', () => {
  it('lê e escreve o formato BOOK.C.V', () => {
    const ref = parseCanonicalRef('GEN.41.5');
    expect(ref).toEqual({ book: 'GEN', chapter: 41, verse: 5 });
    expect(toCanonicalRef(ref!)).toBe('GEN.41.5');
    expect(parseCanonicalRef('1CO.13.4')).toEqual({ book: '1CO', chapter: 13, verse: 4 });
  });

  it('rejeita referências inválidas', () => {
    expect(parseCanonicalRef('JOH.3.16')).toBeNull();
    expect(parseCanonicalRef('GEN.51.1')).toBeNull();
    expect(parseCanonicalRef('GEN.0.1')).toBeNull();
    expect(parseCanonicalRef('gen.1.1')).toBeNull();
  });

  it('formata para leitura humana', () => {
    expect(formatRef({ book: 'GEN', chapter: 41, verse: 5 })).toBe('Gênesis 41:5');
    expect(formatRef({ book: 'PSA', chapter: 23, verse: 1 })).toBe('Salmo 23:1');
    expect(formatRef({ book: 'JHN', chapter: 3, verse: 16 })).toBe('João 3:16');
  });
});
