import { useEffect, useState } from 'react';

import { passageText } from '@/features/bible/quote';

import { useRepositories } from './useRepositories';

interface RangeLike {
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd: number;
}

const keyOf = (r: RangeLike) => `${r.book}.${r.chapter}.${r.verseStart}-${r.verseEnd}`;

/** Busca no banco bíblico o texto dos trechos exibidos numa lista (só os visíveis/carregados). */
export function useVerseTexts(ranges: RangeLike[]): Record<string, string> {
  const { bible } = useRepositories();
  const [texts, setTexts] = useState<Record<string, string>>({});
  const missing = ranges.filter((r) => !(keyOf(r) in texts));
  const signature = missing.map(keyOf).join('|');

  useEffect(() => {
    if (!signature) return;
    let active = true;
    Promise.all(
      missing.map(async (r) => [keyOf(r), passageText(await bible.getVerseRange(r.book, r.chapter, r.verseStart, r.verseEnd))] as const),
    )
      .then((entries) => {
        if (active) setTexts((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, bible]);

  return texts;
}

export const rangeKey = keyOf;
