import { DEVOTIONALS } from '@/features/devotional/content';
import { addDays, startOfWeek } from '@/features/devotional/week';
import { parseReference } from '@/features/bible/referenceQuery';
import { GUIDED } from '@/features/explore/catalog';
import type { JournalFilter } from '@/repositories/journalRepository';
import type { JournalEntry } from '@/types/userData';
import { daysBetween } from '@/utils/dates';
import { normalizeForSearch } from '@/utils/text';

import { categoriesMatching } from './categories';

/**
 * Interpreta a busca do Diário (5.2): texto do título e do registro,
 * nome da categoria, referência bíblica ("João 3", "Sl 23:1") e título do
 * conteúdo de origem. Tudo vira parâmetros de uma consulta local.
 */
export function buildJournalSearch(input: string): JournalFilter['search'] | undefined {
  const text = normalizeForSearch(input);
  if (text.length < 2) return undefined;
  const parsed = parseReference(input);
  const ref = parsed?.chapter
    ? { book: parsed.book.code, chapter: parsed.chapter, verse: parsed.verseStart }
    : parsed && text.length >= 3
      ? { book: parsed.book.code }
      : undefined;
  const sourcePatterns: string[] = [];
  if (text.length >= 3) {
    for (const d of DEVOTIONALS) {
      if (normalizeForSearch(d.title).includes(text)) sourcePatterns.push(`${d.id}@%`, `devotional:${d.id}/%`);
    }
    for (const c of GUIDED) {
      if (normalizeForSearch(c.title).includes(text)) sourcePatterns.push(`${c.kind}:${c.id}/%`);
    }
  }
  return { text, categories: categoriesMatching(text), ref, sourcePatterns };
}

export interface JournalSection {
  key: string;
  title: string;
  entries: JournalEntry[];
}

/** Agrupa por período, do mais recente ao mais antigo: Hoje, Ontem, Esta semana, meses. */
export function groupEntries(entries: JournalEntry[], today: string, locale = 'pt-BR'): JournalSection[] {
  const monday = startOfWeek(today);
  const sections: JournalSection[] = [];
  for (const entry of entries) {
    const diff = daysBetween(entry.entryDate, today);
    let key: string;
    let title: string;
    if (diff <= 0) {
      key = 'today';
      title = 'Hoje';
    } else if (diff === 1) {
      key = 'yesterday';
      title = 'Ontem';
    } else if (entry.entryDate >= monday) {
      key = 'week';
      title = 'Esta semana';
    } else if (entry.entryDate >= addDays(monday, -7)) {
      key = 'last-week';
      title = 'Semana passada';
    } else {
      key = entry.entryDate.slice(0, 7);
      const [y, m] = key.split('-').map(Number) as [number, number];
      const label = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 15));
      title = label.charAt(0).toUpperCase() + label.slice(1);
    }
    const last = sections[sections.length - 1];
    if (last?.key === key) last.entries.push(entry);
    else sections.push({ key, title, entries: [entry] });
  }
  return sections;
}

/** "29 de novembro" (ano só quando diferente do atual). */
export function entryDayLabel(entryDate: string, today: string, locale = 'pt-BR'): string {
  const [y, m, d] = entryDate.split('-').map(Number) as [number, number, number];
  const sameYear = entryDate.slice(0, 4) === today.slice(0, 4);
  return new Intl.DateTimeFormat(locale, sameYear ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(y, m - 1, d, 12),
  );
}
