import type { JournalEntry } from '@/types/userData';

import { getGuided } from '@/features/explore/catalog';

import { getDevotional } from './content';
import { fromIsoDate } from './week';

/** Descrição da origem de um registro do Diário: "Oração · Devocional “Título”, 29 de novembro". */
export function journalOrigin(entry: Pick<JournalEntry, 'kind' | 'source' | 'sourceRef'> & { category?: JournalEntry['category'] }): string {
  const kind = entry.kind === 'prayer' ? 'Oração' : 'Reflexão';
  if (entry.source === 'free') return 'Escrito no Diário';
  if (entry.source === 'devotional' && entry.sourceRef) {
    const [id, date] = entry.sourceRef.split('@');
    const devotional = id ? getDevotional(id) : undefined;
    const day = date
      ? new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' }).format(fromIsoDate(date))
      : '';
    return `${kind} · Devocional${devotional ? ` “${devotional.title}”` : ''}${day ? `, ${day}` : ''}`;
  }
  if (entry.source === 'plan' && entry.sourceRef) {
    // "<tipo>:<conteúdo>/<etapa>" (D-047)
    const m = /^(journey|study|devotional):([^/]+)(?:\/(.+))?$/.exec(entry.sourceRef);
    if (m) {
      const [, type, id, rest] = m;
      if (type === 'devotional') {
        const d = getDevotional(id!);
        return `${kind} · Devocional${d ? ` “${d.title}”` : ''}, pelo catálogo`;
      }
      const c = getGuided(id!);
      const step = c?.steps.find((s) => s.id === rest);
      const label = type === 'journey' ? 'Jornada' : 'Estudo';
      return `${kind} · ${label}${c ? ` “${c.title}”` : ''}${step ? `, ${type === 'journey' ? 'etapa' : 'lição'} ${step.order}` : ''}`;
    }
  }
  if (entry.source === 'bible') return entry.category && entry.category !== 'verse' ? `${kind} · Leitura da Bíblia` : 'Versículo · Leitura da Bíblia';
  return kind;
}
