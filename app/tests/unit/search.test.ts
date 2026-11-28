import { buildFtsQuery, highlightSegments, searchTerms } from '@/features/bible/search';

describe('consulta de busca textual', () => {
  it('transforma palavras em termos com prefixo', () => {
    expect(buildFtsQuery('graça')).toBe('"graça"*');
    expect(buildFtsQuery('Senhor meu pastor')).toBe('"senhor"* "meu"* "pastor"*');
  });

  it('descarta pontuação e operadores do FTS', () => {
    expect(buildFtsQuery('amor" OR "ódio*')).toBe('"amor"* "or"* "ódio"*');
    expect(buildFtsQuery('(fé) - esperança!')).toBe('"fé"* "esperança"*');
  });

  it('ignora entradas sem termos pesquisáveis', () => {
    expect(buildFtsQuery('')).toBeNull();
    expect(buildFtsQuery('  ?! ')).toBeNull();
    expect(buildFtsQuery('a')).toBeNull();
  });
});

describe('frases e destaque', () => {
  it('trecho entre aspas vira frase exata', () => {
    expect(buildFtsQuery('"Deus amou"')).toBe('"deus amou"*');
    expect(buildFtsQuery('"o Senhor é o meu pastor" nada')).toBe('"o senhor é o meu pastor"* "nada"*');
    expect(buildFtsQuery('"amor')).toBe('"amor"*');
  });

  it('destaca termos ignorando acentos, preservando o texto original', () => {
    const terms = searchTerms('graca');
    const segments = highlightSegments('Pela graça sois salvos; graças a Deus.', terms);
    expect(segments.map((s) => s.text).join('')).toBe('Pela graça sois salvos; graças a Deus.');
    expect(segments.filter((s) => s.match).map((s) => s.text)).toEqual(['graça', 'graça']);
  });

  it('não destaca o meio de palavras', () => {
    const segments = highlightSegments('desamor e amor', searchTerms('amor'));
    expect(segments.filter((s) => s.match).map((s) => s.text)).toEqual(['amor']);
  });
});
