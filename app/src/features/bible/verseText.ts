/**
 * Remove os colchetes editoriais da Bíblia Livre, mantendo o conteúdo
 * interno como texto normal (decisão A-12). Ex.: "[seja]" → "seja".
 */
export function stripEditorialBrackets(text: string): string {
  return text.replace(/\[([^[\]\r\n]+)\]/g, '$1');
}
