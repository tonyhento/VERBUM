import type { Href } from 'expo-router';

import type { JournalCategory } from '@/types/userData';

const h = (s: string) => s as Href;

/** Rotas do Diário (Etapa 5). */
export const journalRoutes = {
  list: h('/diario'),
  entry: (id: string) => h(`/registro/${id}`),
  edit: (id: string) => h(`/registro/${id}/editar`),
  /** Novo registro; `ref` no formato "JHN.3.16-18" leva uma passagem pronta. */
  create: (opts: { category?: JournalCategory; ref?: string } = {}) => {
    const q = [opts.category ? `categoria=${opts.category}` : '', opts.ref ? `ref=${encodeURIComponent(opts.ref)}` : '']
      .filter(Boolean)
      .join('&');
    return h(q ? `/registro/novo?${q}` : '/registro/novo');
  },
};

/** Chave do rascunho: um para novo registro e um por registro em edição (D-050). */
export const draftKey = (entryId?: string | null) => (entryId ? `edit:${entryId}` : 'novo');
