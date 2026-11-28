import { buildFtsQuery } from '@/features/bible/search';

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
