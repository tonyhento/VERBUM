/** Seleção contínua de versículos num capítulo (D-030). */
export interface VerseSelection {
  start: number;
  end: number;
}

/**
 * Atualiza a seleção ao tocar num versículo:
 * - sem seleção → seleciona o versículo;
 * - o único selecionado → limpa;
 * - uma ponta do intervalo → encolhe por aquela ponta;
 * - fora do intervalo → estende até ele;
 * - dentro do intervalo → encurta o fim até ele.
 */
export function toggleVerse(
  selection: VerseSelection | null,
  verse: number,
): VerseSelection | null {
  if (!selection) return { start: verse, end: verse };
  const { start, end } = selection;
  if (start === end && verse === start) return null;
  if (verse === start) return { start: start + 1, end };
  if (verse === end) return { start, end: end - 1 };
  if (verse < start) return { start: verse, end };
  if (verse > end) return { start, end: verse };
  return { start, end: verse };
}

export function selectionVerses(selection: VerseSelection): number[] {
  return Array.from({ length: selection.end - selection.start + 1 }, (_, i) => selection.start + i);
}

export function overlaps(
  selection: VerseSelection,
  range: { verseStart: number; verseEnd: number },
): boolean {
  return range.verseStart <= selection.end && range.verseEnd >= selection.start;
}
