import type { JournalEntry } from '@/types/userData';

import { getDevotional } from './content';
import { fromIsoDate } from './week';

/** Descrição da origem de um registro do Diário: "Oração · Devocional “Título”, 29 de novembro". */
export function journalOrigin(entry: Pick<JournalEntry, 'kind' | 'source' | 'sourceRef'>): string {
  const kind = entry.kind === 'prayer' ? 'Oração' : 'Reflexão';
  if (entry.source === 'devotional' && entry.sourceRef) {
    const [id, date] = entry.sourceRef.split('@');
    const devotional = id ? getDevotional(id) : undefined;
    const day = date
      ? new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' }).format(fromIsoDate(date))
      : '';
    return `${kind} · Devocional${devotional ? ` “${devotional.title}”` : ''}${day ? `, ${day}` : ''}`;
  }
  if (entry.source === 'bible') return `${kind} · Leitura da Bíblia`;
  return kind;
}
