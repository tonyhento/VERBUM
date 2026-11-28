/**
 * Monta uma consulta FTS5 segura a partir do texto digitado.
 *
 * - Cada palavra vira um termo entre aspas com busca por prefixo ("gra"*),
 *   combinados com E: todas as palavras precisam aparecer no versículo.
 * - Acentos não importam: o índice usa `remove_diacritics`, e o tokenizador
 *   aplica a mesma normalização à consulta ("graça" = "graca").
 * - Pontuação e operadores do FTS são descartados, o que evita erros de sintaxe.
 *
 * Retorna null quando não sobra nenhum termo pesquisável.
 */
export function buildFtsQuery(input: string, minTermLength = 2): string | null {
  const terms = input
    .toLocaleLowerCase('pt-BR')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((term) => term.length >= minTermLength)
    .slice(0, 8);
  if (terms.length === 0) return null;
  return terms.map((term) => `"${term}"*`).join(' ');
}
