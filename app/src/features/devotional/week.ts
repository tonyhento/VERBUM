import { daysBetween } from '@/utils/dates';

/** Converte AAAA-MM-DD numa data local (meio-dia, para nunca cair no dia vizinho). */
export function fromIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12);
}

/** Soma dias a uma data AAAA-MM-DD, atravessando mês e ano. */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** Segunda-feira da semana que contém a data. */
export function startOfWeek(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = domingo
  return addDays(iso, -((weekday + 6) % 7));
}

/** Os sete dias (segunda a domingo) da semana que começa em `monday`. */
export function weekDays(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export const isFuture = (date: string, today: string) => daysBetween(today, date) > 0;

/** Rótulo do mês da semana: "novembro de 2026" ou "nov. – dez. de 2026". */
export function weekMonthLabel(days: string[], locale = 'pt-BR'): string {
  const first = fromIsoDate(days[0]!);
  const last = fromIsoDate(days[days.length - 1]!);
  if (first.getMonth() === last.getMonth()) {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(first);
  }
  const short = (d: Date) => new Intl.DateTimeFormat(locale, { month: 'short' }).format(d);
  const year =
    first.getFullYear() === last.getFullYear()
      ? String(last.getFullYear())
      : `${first.getFullYear()}/${last.getFullYear()}`;
  return `${short(first)} – ${short(last)} de ${year}`;
}

/** Saudação pelo horário local do aparelho. */
export function greeting(now: Date, name?: string | null): string {
  const h = now.getHours();
  const base = h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite';
  const first = name?.trim().split(/\s+/)[0];
  // O primeiro nome só entra quando cabe com naturalidade no título.
  return first && first.length <= 16 ? `${base}, ${first}.` : `${base}!`;
}
