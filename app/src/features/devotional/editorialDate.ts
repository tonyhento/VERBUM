import { daysBetween, toLocalIsoDate } from '@/utils/dates';

/** Primeiro dia do ciclo de devocionais, preservado do protótipo. */
export const DEVOTIONAL_CYCLE_START = '2026-11-26';

/**
 * Data editorial do devocional: a data local do aparelho (D-012).
 * O devocional muda à meia-noite no fuso de cada pessoa.
 */
export function editorialDate(now: Date = new Date()): string {
  return toLocalIsoDate(now);
}

/** Posição no ciclo de devocionais para uma data editorial (aceita datas anteriores ao início). */
export function cycleIndex(date: string, cycleLength: number): number {
  if (cycleLength <= 0) throw new Error('cycleLength deve ser positivo');
  const offset = daysBetween(DEVOTIONAL_CYCLE_START, date);
  return ((offset % cycleLength) + cycleLength) % cycleLength;
}
