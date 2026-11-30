import type { Href } from 'expo-router';

import { getDevotional } from '@/features/devotional/content';
import { devotionalHref } from '@/features/devotional/navigation';
import { getGuided } from '@/features/explore/catalog';
import { exploreRoutes } from '@/features/explore/navigation';
import type { JournalEntry } from '@/types/userData';

/** Conteúdo espiritual de onde o registro veio, com o caminho de volta (5.4). */
export interface JournalOriginLink {
  /** Ex.: "Devocional “Crescer na graça”", "Jornada “Conhecendo Jesus” · etapa 2". */
  label: string;
  /** Ex.: "29 de novembro", "Reflexão", "Oração". */
  detail: string | null;
  action: string;
  href: Href | null;
}

const longDay = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m - 1, d, 12));
};

/**
 * Resolve a origem de um registro. Devolve `null` para escrita livre ou
 * Bíblia (a passagem já leva ao leitor) e `href: null` quando o conteúdo de
 * origem não existe mais no catálogo.
 */
export function journalOriginLink(entry: Pick<JournalEntry, 'kind' | 'source' | 'sourceRef'>): JournalOriginLink | null {
  const stepLabel = entry.kind === 'prayer' ? 'Oração' : 'Reflexão';
  if (entry.source === 'devotional' && entry.sourceRef) {
    const [id, date] = entry.sourceRef.split('@');
    const devotional = id ? getDevotional(id) : undefined;
    return {
      label: devotional ? `Devocional “${devotional.title}”` : 'Devocional',
      detail: [stepLabel, date ? longDay(date) : null].filter(Boolean).join(' · '),
      action: 'Voltar ao devocional',
      href: devotional && date ? devotionalHref(date, entry.kind === 'prayer' ? 'prayer' : 'reflection') : null,
    };
  }
  if (entry.source === 'plan' && entry.sourceRef) {
    const m = /^(journey|study|devotional):([^/]+)(?:\/(.+))?$/.exec(entry.sourceRef);
    if (!m) return { label: 'Conteúdo de Explorar', detail: null, action: '', href: null };
    const [, type, id = '', rest] = m;
    if (type === 'devotional') {
      const d = getDevotional(id);
      return {
        label: d ? `Devocional “${d.title}”` : 'Devocional',
        detail: `${stepLabel} · pelo catálogo`,
        action: 'Voltar ao devocional',
        href: d ? exploreRoutes.devotional(id) : null,
      };
    }
    const content = getGuided(id);
    const step = content?.steps.find((s) => s.id === rest);
    const noun = type === 'journey' ? 'Jornada' : 'Estudo';
    const stepNoun = type === 'journey' ? 'etapa' : 'lição';
    return {
      label: content ? `${noun} “${content.title}”` : noun,
      detail: step ? `${stepNoun.charAt(0).toUpperCase()}${stepNoun.slice(1)} ${step.order} · ${step.title}` : null,
      action: type === 'journey' ? 'Voltar à jornada' : 'Voltar ao estudo',
      href: content ? (step ? exploreRoutes.step(content.id, step.id) : exploreRoutes.content(content.id)) : null,
    };
  }
  return null;
}
