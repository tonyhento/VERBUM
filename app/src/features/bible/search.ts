/**
 * Monta uma consulta FTS5 segura a partir do texto digitado.
 *
 * - Cada palavra vira um termo entre aspas com busca por prefixo ("gra"*),
 *   combinados com E: todas as palavras precisam aparecer no versículo.
 * - Trechos entre aspas duplas viram frase exata ("deus amou"*), com as
 *   palavras juntas e nessa ordem (a última aceita prefixo).
 * - Acentos não importam: o índice usa `remove_diacritics`, e o tokenizador
 *   aplica a mesma normalização à consulta ("graça" = "graca").
 * - Pontuação e operadores do FTS são descartados, o que evita erros de sintaxe.
 *
 * Retorna null quando não sobra nenhum termo pesquisável.
 */
export function buildFtsQuery(input: string, minTermLength = 2): string | null {
  const parts: string[] = [];
  for (const segment of splitQuoted(input)) {
    const words = tokenize(segment.text);
    if (segment.quoted && words.length >= 2) {
      parts.push(`"${words.slice(0, 12).join(' ')}"*`);
    } else {
      for (const word of words) if (word.length >= minTermLength) parts.push(`"${word}"*`);
    }
  }
  const limited = parts.slice(0, 8);
  return limited.length > 0 ? limited.join(' ') : null;
}

/** Termos usados para destacar o resultado (sem acento, minúsculos). */
export function searchTerms(input: string, minTermLength = 2): string[] {
  const terms = new Set<string>();
  for (const segment of splitQuoted(input)) {
    for (const word of tokenize(segment.text)) {
      if (word.length >= minTermLength || segment.quoted) terms.add(stripMarks(word));
    }
  }
  return [...terms];
}

export interface TextSegment {
  text: string;
  match: boolean;
}

/**
 * Divide o texto em trechos marcando as palavras que começam por algum termo,
 * ignorando acentos e maiúsculas (mesma regra do índice: "graca" acha "graça").
 */
export function highlightSegments(text: string, terms: string[]): TextSegment[] {
  if (terms.length === 0) return [{ text, match: false }];
  const segments: TextSegment[] = [];
  const push = (value: string, match: boolean) => {
    if (!value) return;
    const last = segments.at(-1);
    if (last && last.match === match) last.text += value;
    else segments.push({ text: value, match });
  };
  const wordPattern = /[\p{L}\p{N}]+/gu;
  let cursor = 0;
  for (const found of text.matchAll(wordPattern)) {
    const word = found[0];
    const index = found.index ?? 0;
    push(text.slice(cursor, index), false);
    const plain = stripMarks(word.toLocaleLowerCase('pt-BR'));
    const term = terms
      .filter((t) => plain.startsWith(t))
      .sort((a, b) => b.length - a.length)[0];
    if (term) {
      // Destaca só a parte que corresponde ao termo (prefixo), mantendo acentos originais.
      const cut = prefixLength(word, term.length);
      push(word.slice(0, cut), true);
      push(word.slice(cut), false);
    } else {
      push(word, false);
    }
    cursor = index + word.length;
  }
  push(text.slice(cursor), false);
  return segments;
}

function splitQuoted(input: string): { text: string; quoted: boolean }[] {
  const pieces = input.split('"');
  const balanced = pieces.length % 2 === 1;
  if (!balanced) return [{ text: input, quoted: false }];
  return pieces.map((text, i) => ({ text, quoted: i % 2 === 1 }));
}

function tokenize(text: string): string[] {
  return text
    .toLocaleLowerCase('pt-BR')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

function stripMarks(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '');
}

/** Quantos caracteres da palavra original correspondem a `n` letras sem acento. */
function prefixLength(word: string, n: number): number {
  let letters = 0;
  let i = 0;
  const chars = [...word];
  for (; i < chars.length && letters < n; i++) {
    letters += stripMarks(chars[i] ?? '').length;
  }
  return chars.slice(0, i).join('').length;
}
