/** Data local do aparelho no formato YYYY-MM-DD (D-012). */
export function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Dias inteiros entre duas datas YYYY-MM-DD (b − a), sem efeito de horário de verão. */
export function daysBetween(a: string, b: string): number {
  const toUtc = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86_400_000);
}

/** Ex.: "sábado, 28 de novembro". */
export function formatLongDate(date: Date, locale = 'pt-BR'): string {
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(
    date,
  );
}

/** "hoje às 14:05", "ontem às 09:10" ou "28 de nov. de 2026" — data e hora locais. */
export function formatActivityDate(iso: string, now: Date = new Date(), locale = 'pt-BR'): string {
  const date = new Date(iso);
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date);
  const diff = daysBetween(toLocalIsoDate(date), toLocalIsoDate(now));
  if (diff === 0) return `hoje às ${time}`;
  if (diff === 1) return `ontem às ${time}`;
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/** "28 de novembro de 2026 às 14:05" */
export function formatDateTime(iso: string, locale = 'pt-BR'): string {
  const date = new Date(iso);
  const day = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date);
  return `${day} às ${time}`;
}
