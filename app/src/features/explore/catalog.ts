import { getBook } from '@/features/bible/books';
import { formatChapter, formatRange } from '@/features/bible/reference';
import { DEVOTIONALS, type CoverId, type Devotional } from '@/features/devotional/content';
import type { BookCode } from '@/types/bible';
import { normalizeForSearch } from '@/utils/text';

import exploreData from '../../content/explore.json';
import planData from '../../content/plan-biblia-em-um-ano.json';

export type ContentKind = 'journey' | 'study' | 'plan' | 'devotional';

export interface Passage {
  book: BookCode;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  wholeChapter: boolean;
}

export interface ContentStep {
  id: string;
  order: number;
  title: string;
  passage: Passage;
  intro: string | null;
  /** Explicação/orientação do estudo (texto editorial, não Escritura). */
  explanation: string | null;
  question: string | null;
  prayer: string | null;
}

export interface Review {
  status: string;
  note: string;
  pendingFields: string[];
}

/** Jornada ou estudo: experiência guiada em etapas. */
export interface GuidedContent {
  id: string;
  kind: 'journey' | 'study';
  title: string;
  description: string;
  goal: string | null;
  theme: string | null;
  cover: CoverId | null;
  durationMinutes: number | null;
  editorialVersion: number;
  review: Review;
  steps: ContentStep[];
}

export interface ReadingPlan {
  id: string;
  kind: 'plan';
  title: string;
  description: string;
  cover: CoverId | null;
  editorialVersion: number;
  review: Review;
  days: { day: number; chapters: string[] }[];
}

export const CATALOG_VERSION: string = exploreData.contentVersion;
export const GUIDED = exploreData.items as GuidedContent[];
export const JOURNEYS = GUIDED.filter((c) => c.kind === 'journey');
export const STUDIES = GUIDED.filter((c) => c.kind === 'study');
export const PLANS = [planData as ReadingPlan];

export const KIND_LABEL: Record<ContentKind, { singular: string; plural: string; step: string }> = {
  journey: { singular: 'Jornada', plural: 'Jornadas', step: 'Etapa' },
  study: { singular: 'Estudo', plural: 'Estudos', step: 'Lição' },
  plan: { singular: 'Plano', plural: 'Planos', step: 'Dia' },
  devotional: { singular: 'Devocional', plural: 'Devocionais', step: 'Etapa' },
};

/** Slug de categoria (rota /categoria/[slug]) ↔ tipo de conteúdo. */
export const CATEGORY_SLUGS: Record<string, ContentKind> = {
  jornadas: 'journey',
  estudos: 'study',
  planos: 'plan',
  devocionais: 'devotional',
};

/** "João 1" para capítulo inteiro; "Marcos 1:14–20" para trecho. */
export const passageLabel = (p: Passage) => (p.wholeChapter ? formatChapter(p.book, p.chapter) : formatRange(p));

export const getGuided = (id: string) => GUIDED.find((c) => c.id === id);
export const getPlan = (id: string) => PLANS.find((p) => p.id === id);

/** Todos os capítulos de um plano, na ordem ("GEN.1"). */
export const planChapters = (plan: ReadingPlan) => plan.days.flatMap((d) => d.chapters);

export function contentTitle(kind: ContentKind, id: string): string | null {
  if (kind === 'plan') return getPlan(id)?.title ?? null;
  if (kind === 'devotional') return DEVOTIONALS.find((d) => d.id === id)?.title ?? null;
  return getGuided(id)?.title ?? null;
}

export function contentSteps(kind: ContentKind, id: string): string[] {
  if (kind === 'plan') {
    const plan = getPlan(id);
    return plan ? planChapters(plan) : [];
  }
  if (kind === 'devotional') return [];
  return getGuided(id)?.steps.map((s) => s.id) ?? [];
}

export interface SearchResults {
  journey: GuidedContent[];
  study: GuidedContent[];
  plan: ReadingPlan[];
  devotional: Devotional[];
}

const norm = (s: string | null | undefined) => normalizeForSearch(s ?? '');
const bookNames = (books: BookCode[]) => books.map((b) => getBook(b)?.name ?? b).join(' ');

/**
 * Busca local de Explorar (independente da busca das Escrituras): título,
 * descrição, tema, categoria, nome dos livros e referências das etapas.
 * Todas as palavras precisam aparecer (sem acento, sem maiúsculas).
 */
export function searchCatalog(query: string): SearchResults {
  const terms = norm(query).split(/\s+/).filter((t) => t.length >= 2);
  const empty: SearchResults = { journey: [], study: [], plan: [], devotional: [] };
  if (terms.length === 0) return empty;
  const matches = (haystack: string) => terms.every((t) => haystack.includes(t));

  for (const c of GUIDED) {
    const hay = norm(
      [
        c.title,
        c.description,
        c.theme,
        KIND_LABEL[c.kind].singular,
        KIND_LABEL[c.kind].plural,
        bookNames(c.steps.map((s) => s.passage.book)),
        c.steps.map((s) => `${s.title} ${s.passage.chapter}`).join(' '),
      ].join(' '),
    );
    if (matches(hay)) empty[c.kind].push(c);
  }
  for (const p of PLANS) {
    if (matches(norm(`${p.title} ${p.description} plano planos leitura`))) empty.plan.push(p);
  }
  for (const d of DEVOTIONALS) {
    const hay = norm(`${d.title} ${d.theme ?? ''} devocional devocionais ${bookNames([d.reference.book])} ${d.reference.chapter} ${d.reflection}`);
    if (matches(hay)) empty.devotional.push(d);
  }
  return empty;
}

/** Resumo dos capítulos de um dia: "Gênesis 1–3", "Gênesis 50 · Êxodo 1–2". */
export function chaptersLabel(chapters: string[]): string {
  const groups: { book: string; from: number; to: number }[] = [];
  for (const c of chapters) {
    const [book, n] = c.split('.') as [string, string];
    const chapter = Number(n);
    const last = groups.at(-1);
    if (last && last.book === book && last.to === chapter - 1) last.to = chapter;
    else groups.push({ book, from: chapter, to: chapter });
  }
  return groups
    .map((g) => {
      const name = getBook(g.book)?.name ?? g.book;
      return g.from === g.to ? `${name} ${g.from}` : `${name} ${g.from}–${g.to}`;
    })
    .join(' · ');
}

/** Primeiro dia com capítulos pendentes (1-based) ou null se o plano está completo. */
export function currentPlanDay(plan: ReadingPlan, done: { has: (id: string) => boolean }): number | null {
  const day = plan.days.find((d) => d.chapters.some((c) => !done.has(c)));
  return day ? day.day : null;
}
