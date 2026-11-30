import { useMemo } from 'react';

import { useDatabases } from '@/database/DatabaseProvider';
import { createAnnotationsRepository } from '@/repositories/annotationsRepository';
import { createBibleRepository } from '@/repositories/bibleRepository';
import { createContentRepository } from '@/repositories/contentRepository';
import { createDevotionalRepository } from '@/repositories/devotionalRepository';
import { createJournalRepository } from '@/repositories/journalRepository';
import { createProgressRepository } from '@/repositories/progressRepository';
import { createReadingRepository } from '@/repositories/readingRepository';
import { usePreferencesStore } from '@/state/preferencesStore';

/** Repositórios ligados aos bancos abertos e à identidade ativa. */
export function useRepositories() {
  const { bible, user } = useDatabases();
  const ownerId = usePreferencesStore((s) => s.ownerId);
  return useMemo(
    () => ({
      bible: createBibleRepository(bible),
      annotations: createAnnotationsRepository(user, ownerId),
      reading: createReadingRepository(user, ownerId),
      journal: createJournalRepository(user, ownerId),
      devotional: createDevotionalRepository(user, ownerId),
      content: createContentRepository(user, ownerId),
      progress: createProgressRepository(user, ownerId),
    }),
    [bible, user, ownerId],
  );
}
