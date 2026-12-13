/**
 * Remove os colchetes editoriais da Bíblia Livre, mantendo o conteúdo
 * interno como texto normal (decisão A-12). Ex.: "[seja]" → "seja".
 */
export function stripEditorialBrackets(text: string): string {
  return text.replace(/\[([^[\]\r\n]+)\]/g, '$1');
}

/**
 * Letras hebraicas que a Bíblia Livre coloca, entre colchetes editoriais, no
 * início de cada estrofe do Salmo 119 ("[Nun]: Tua palavra é lâmpada…"). São
 * títulos editoriais, não texto bíblico: ficam no dado e não aparecem na
 * exibição (D-066). Outros inícios com colchete ("[Dizendo]:", "[Ela]:") ficam.
 */
const PSALM_119_LETTERS =
  'Álefe|Bete|Guímel|Dálete|Hê|Vau|Záin|Hete|Tete|Iode|Cafe|Lâmede|Mem|Nun|Sâmeque|Áin|Pê|Tsadê|Cofe|Rexe|Xin|Tau';
const ACROSTIC_HEADING = new RegExp(`^\\[(?:${PSALM_119_LETTERS})\\]:\\s*`, 'u');

/** Texto do versículo para exibição: sem a letra do acróstico e sem colchetes editoriais. */
export function displayVerseText(text: string): string {
  return stripEditorialBrackets(text.replace(ACROSTIC_HEADING, ''));
}
