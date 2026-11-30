import type { Href } from 'expo-router';

import { formatChapter } from '@/features/bible/reference';
import { readerHref } from '@/features/bible/navigation';
import { getDevotional } from '@/features/devotional/content';
import { devotionalHref } from '@/features/devotional/navigation';
import { chaptersLabel, getGuided, getPlan } from '@/features/explore/catalog';
import { exploreRoutes } from '@/features/explore/navigation';
import { journalRoutes } from '@/features/journal/navigation';
import type { JournalCategory } from '@/types/userData';

import type { ActivityEvent } from './types';

export interface ActivityDescription {
  title: string;
  /** Identificação mínima; nunca o texto pessoal de um registro. */
  detail: string | null;
  href: Href | null;
}

const JOURNAL_TITLE: Record<JournalCategory, string> = {
  reflection: 'Reflexão registrada',
  prayer: 'Oração registrada',
  verse: 'Versículo guardado no Diário',
  gratitude: 'Gratidão registrada',
  free: 'Registro livre no Diário',
};

/** Texto e destino de uma atividade do histórico (5.5). */
export function describeActivity(e: ActivityEvent): ActivityDescription {
  switch (e.type) {
    case 'devotional': {
      const d = getDevotional(e.devotionalId);
      return {
        title: 'Devocional concluído',
        detail: d ? (e.via === 'catalog' ? `${d.title} · pelo catálogo` : d.title) : null,
        href: e.via === 'daily' && e.editorialDate ? devotionalHref(e.editorialDate) : d ? exploreRoutes.devotional(d.id) : null,
      };
    }
    case 'chapter':
      return { title: 'Capítulo lido', detail: formatChapter(e.book, e.chapter), href: readerHref(e.book, e.chapter) };
    case 'journey_step':
    case 'study_step': {
      const c = getGuided(e.contentId);
      const step = c?.steps.find((s) => s.id === e.stepId);
      const noun = e.type === 'journey_step' ? 'etapa' : 'lição';
      return {
        title: e.type === 'journey_step' ? 'Etapa de jornada concluída' : 'Lição de estudo concluída',
        detail: c ? `${c.title}${step ? ` · ${noun} ${step.order}` : ''}` : null,
        href: c && step ? exploreRoutes.step(c.id, step.id) : c ? exploreRoutes.content(c.id) : null,
      };
    }
    case 'plan_chapter': {
      const plan = getPlan(e.contentId);
      const day = plan?.days.find((d) => d.chapters.includes(e.stepId));
      return {
        title: 'Leitura do plano',
        detail: plan ? `${plan.title} · ${chaptersLabel([e.stepId])}` : null,
        href: plan && day ? exploreRoutes.planDay(plan.id, day.day) : null,
      };
    }
    case 'content_completed': {
      const title = e.contentKind === 'plan' ? getPlan(e.contentId)?.title : getGuided(e.contentId)?.title;
      const label = e.contentKind === 'journey' ? 'Jornada concluída' : e.contentKind === 'study' ? 'Estudo concluído' : 'Plano concluído';
      return {
        title: label,
        detail: title ?? null,
        href: e.contentKind === 'plan' ? exploreRoutes.plan(e.contentId) : exploreRoutes.content(e.contentId),
      };
    }
    case 'journal':
      return { title: JOURNAL_TITLE[e.category] ?? 'Registro no Diário', detail: null, href: journalRoutes.entry(e.entryId) };
  }
}
