import type { Href } from 'expo-router';

import type { ContentKind } from './catalog';

const h = (s: string) => s as Href;

export const exploreRoutes = {
  explore: h('/explorar'),
  search: h('/explorar-busca'),
  saved: h('/salvos'),
  category: (slug: string) => h(`/categoria/${slug}`),
  content: (id: string) => h(`/conteudo/${id}`),
  step: (id: string, stepId: string) => h(`/conteudo/${id}/etapa/${encodeURIComponent(stepId.split('/').pop() ?? stepId)}`),
  plan: (id: string) => h(`/plano/${id}`),
  planDay: (id: string, day: number) => h(`/plano/${id}/dia/${day}`),
  devotional: (id: string) => h(`/catalogo/${id}`),
};

/** Destino de um item do catálogo, por tipo. */
export function contentHref(kind: ContentKind, id: string): Href {
  if (kind === 'plan') return exploreRoutes.plan(id);
  if (kind === 'devotional') return exploreRoutes.devotional(id);
  return exploreRoutes.content(id);
}
