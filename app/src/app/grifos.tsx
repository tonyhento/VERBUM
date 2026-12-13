import { Stack, useRouter } from 'expo-router';
import { View } from 'react-native';

import { PassageCard } from '@/features/bible/components/PassageCard';
import { PersonalList } from '@/features/bible/components/PersonalList';
import { readerHref } from '@/features/bible/navigation';
import { formatRange } from '@/features/bible/reference';
import { usePagedList } from '@/hooks/usePagedList';
import { useRepositories } from '@/hooks/useRepositories';
import { rangeKey, useVerseTexts } from '@/hooks/useVerseTexts';
import { highlightLabels, useTheme } from '@/theme';

export default function HighlightsScreen() {
  const router = useRouter();
  const { colors, highlights } = useTheme();
  const { annotations } = useRepositories();
  const list = usePagedList((limit, offset) => annotations.listHighlights(limit, offset), [annotations]);
  const ranges = list.items.map((h) => ({ book: h.book, chapter: h.chapter, verseStart: h.verse, verseEnd: h.verse }));
  const texts = useVerseTexts(ranges);

  return (
    <>
      <Stack.Screen options={{ title: 'Grifos' }} />
      <PersonalList
        list={list}
        keyOf={(h) => h.id}
        emptyArt="grifos"
        emptyTitle="Nenhum grifo ainda"
        emptyDescription="Toque num versículo durante a leitura e escolha uma cor para grifá-lo."
        renderItem={(h) => {
          const range = { book: h.book, chapter: h.chapter, verseStart: h.verse, verseEnd: h.verse };
          return (
            <PassageCard
              reference={formatRange(range)}
              text={texts[rangeKey(range)]}
              meta={`Grifo ${highlightLabels[h.color].toLowerCase()}`}
              leading={
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 7,
                    backgroundColor: highlights[h.color],
                    borderWidth: 1,
                    borderColor: colors.separator,
                  }}
                />
              }
              onPress={() => router.push(readerHref(h.book, h.chapter, h.verse))}
            />
          );
        }}
      />
    </>
  );
}
