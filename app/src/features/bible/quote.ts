import { formatRange } from './reference';
import { stripEditorialBrackets } from './verseText';

/** Texto do trecho para citação (sem colchetes editoriais, versículos unidos por espaço). */
export function passageText(verses: { text: string }[]): string {
  return verses.map((v) => stripEditorialBrackets(v.text).trim()).join(' ');
}

/** Texto para copiar ou compartilhar: “…” — João 3:16 (BLIVRE). */
export function shareableQuote(
  range: { book: string; chapter: number; verseStart: number; verseEnd: number },
  verses: { text: string }[],
): string {
  return `“${passageText(verses)}”\n— ${formatRange(range)} (BLIVRE)`;
}
