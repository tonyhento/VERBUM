import { useEffect, useState } from 'react';

import { useDatabases } from '@/database/DatabaseProvider';
import { createBibleRepository } from '@/repositories/bibleRepository';
import type { BibleMeta, Verse, VerseRef } from '@/types/bible';

/** Lê os metadados do banco bíblico e, opcionalmente, um versículo de amostra. */
export function useBibleMeta(sample?: VerseRef) {
  const { bible } = useDatabases();
  const [meta, setMeta] = useState<BibleMeta | null>(null);
  const [verse, setVerse] = useState<Verse | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const book = sample?.book;
  const chapter = sample?.chapter;
  const verseNumber = sample?.verse;

  useEffect(() => {
    let active = true;
    const repository = createBibleRepository(bible);
    Promise.all([
      repository.getMeta(),
      book && chapter && verseNumber
        ? repository.getVerse({ book, chapter, verse: verseNumber })
        : null,
    ])
      .then(([metaResult, verseResult]) => {
        if (!active) return;
        setMeta(metaResult);
        setVerse(verseResult);
      })
      .catch((e: unknown) => active && setError(e instanceof Error ? e : new Error(String(e))));
    return () => {
      active = false;
    };
  }, [bible, book, chapter, verseNumber]);

  return { meta, verse, error };
}
