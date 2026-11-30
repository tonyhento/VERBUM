import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import type { Enrollment } from '@/repositories/contentRepository';

import type { ContentKind } from './catalog';

export type EnrollmentWithCount = Enrollment & { completedSteps: number };

/** Participações e salvos da identidade ativa, lidos do SQLite (recarrega no foco e após mudanças). */
export function useExploreState() {
  const { content } = useRepositories();
  const data = useAsyncData(async () => {
    const [enrollments, saved, primary] = await Promise.all([
      content.list(),
      content.listSaved(),
      content.primaryJourney(),
    ]);
    const byKey = new Map(enrollments.map((e) => [`${e.contentKind}:${e.contentId}`, e]));
    return { enrollments, byKey, saved, primary };
  }, [content]);
  const enrollment = (kind: ContentKind, id: string): EnrollmentWithCount | undefined =>
    data.data?.byKey.get(`${kind}:${id}`);
  return { ...data, enrollment };
}
