import { BOOKS } from '@/features/bible/books';
import { addDays } from '@/features/devotional/week';
import { getPlan, type ReadingPlan } from '@/features/explore/catalog';
import { toLocalIsoDate } from '@/utils/dates';

import type { ActivityEvent, BibleProgress, WeekSummary } from './types';

/**
 * Regras de cálculo da Caminhada (D-051), fora da interface.
 * Toda data é a data local do aparelho (D-012); a semana começa na segunda.
 */

/** Início (inclusive) e fim (exclusivo) de um intervalo de datas locais, em ISO UTC. */
export function localRangeIso(fromDate: string, toDateExclusive: string): { from: string; to: string } {
  const at = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
    return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
  };
  return { from: at(fromDate), to: at(toDateExclusive) };
}

export const localDateOf = (iso: string) => toLocalIsoDate(new Date(iso));

/**
 * O mesmo devocional concluído no mesmo dia pelo Início e pelo catálogo
 * conta uma vez (integrações não duplicam atividades).
 */
export function dedupeEvents(events: ActivityEvent[]): ActivityEvent[] {
  const seen = new Set<string>();
  return events.filter((e) => {
    const key = e.type === 'devotional' ? `dev|${e.devotionalId}|${e.date}` : `${e.type}|${e.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Atividades agrupadas por data local, já sem duplicações. */
export function eventsByDay(events: ActivityEvent[]): Map<string, ActivityEvent[]> {
  const map = new Map<string, ActivityEvent[]>();
  for (const e of dedupeEvents(events)) {
    const list = map.get(e.date);
    if (list) list.push(e);
    else map.set(e.date, [e]);
  }
  return map;
}

/**
 * Dias do plano concluídos: um dia conta quando todos os seus capítulos
 * estão marcados; a data é a do último capítulo marcado.
 */
export function planDayCompletions(plan: ReadingPlan, marks: Map<string, string>): { day: number; at: string }[] {
  const out: { day: number; at: string }[] = [];
  for (const d of plan.days) {
    let last = '';
    let complete = d.chapters.length > 0;
    for (const ch of d.chapters) {
      const at = marks.get(ch);
      if (!at) {
        complete = false;
        break;
      }
      if (at > last) last = at;
    }
    if (complete) out.push({ day: d.day, at: last });
  }
  return out;
}

/**
 * Resumo da semana com dados reais. Fórmulas:
 * capítulos = capítulos únicos marcados como lidos no leitor; devocionais =
 * conclusões (diário + catálogo, sem repetir o mesmo no mesmo dia);
 * orações/reflexões = registros criados (editar não conta); etapas e lições
 * = conclusões explícitas; plano = dias do plano completados na semana.
 */
export function summarizeWeek(
  weekStart: string,
  events: ActivityEvent[],
  planDays: { at: string }[] = [],
): WeekSummary {
  const end = addDays(weekStart, 7);
  const inWeek = dedupeEvents(events).filter((e) => e.date >= weekStart && e.date < end);
  const chapters = new Set<string>();
  const summary: WeekSummary = {
    weekStart,
    chaptersRead: 0,
    devotionalsCompleted: 0,
    prayers: 0,
    reflections: 0,
    otherEntries: 0,
    journeySteps: 0,
    studyLessons: 0,
    planDays: 0,
    activeDays: 0,
  };
  const days = new Set<string>();
  for (const e of inWeek) {
    days.add(e.date);
    switch (e.type) {
      case 'chapter':
        chapters.add(`${e.book}.${e.chapter}`);
        break;
      case 'devotional':
        summary.devotionalsCompleted += 1;
        break;
      case 'journal':
        if (e.category === 'prayer') summary.prayers += 1;
        else if (e.category === 'reflection') summary.reflections += 1;
        else summary.otherEntries += 1;
        break;
      case 'journey_step':
        summary.journeySteps += 1;
        break;
      case 'study_step':
        summary.studyLessons += 1;
        break;
      default:
        break;
    }
  }
  summary.chaptersRead = chapters.size;
  for (const d of planDays) {
    const date = localDateOf(d.at);
    if (date >= weekStart && date < end) {
      summary.planDays += 1;
      days.add(date);
    }
  }
  summary.activeDays = days.size;
  return summary;
}

/** Progresso da leitura bíblica: capítulos únicos marcados, nunca acima de 100%. */
export function bibleProgress(
  completedByBook: Map<string, number>,
  visitsByBook: Map<string, { visited: number; revisited: number }> = new Map(),
): BibleProgress {
  const books = BOOKS.map((b) => ({
    book: b.code,
    name: b.name,
    testament: b.testament,
    chapters: b.chapters,
    completed: Math.min(b.chapters, Math.max(0, completedByBook.get(b.code) ?? 0)),
    visited: Math.min(b.chapters, visitsByBook.get(b.code)?.visited ?? 0),
  }));
  const sum = (list: typeof books, k: 'chapters' | 'completed') => list.reduce((n, b) => n + b[k], 0);
  const ot = books.filter((b) => b.testament === 'OT');
  const nt = books.filter((b) => b.testament === 'NT');
  let revisited = 0;
  for (const v of visitsByBook.values()) revisited += v.revisited;
  return {
    total: sum(books, 'chapters'),
    completed: sum(books, 'completed'),
    ot: { total: sum(ot, 'chapters'), completed: sum(ot, 'completed') },
    nt: { total: sum(nt, 'chapters'), completed: sum(nt, 'completed') },
    visited: books.reduce((n, b) => n + b.visited, 0),
    revisited,
    books,
  };
}

/** Percentual inteiro (arredondado para baixo; 100 só quando completo). */
export const percent = (done: number, total: number) =>
  total <= 0 ? 0 : done >= total ? 100 : Math.floor((done / total) * 100);

/** Semanas (segunda a domingo) que cobrem o mês; dias fora do mês ficam `null`. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  const daysInMonth = new Date(year, month, 0).getDate();
  const weekday = (new Date(year, month - 1, 1).getDay() + 6) % 7; // 0 = segunda
  const cells: (string | null)[] = Array.from({ length: weekday }, () => null);
  for (let i = 0; i < daysInMonth; i++) cells.push(addDays(first, i));
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export const ANNUAL_PLAN = getPlan('plano-biblia-em-um-ano');
