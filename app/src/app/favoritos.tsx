import { Stack, useRouter } from 'expo-router';
import { Bookmark } from 'lucide-react-native';

import { PassageCard } from '@/features/bible/components/PassageCard';
import { PersonalList } from '@/features/bible/components/PersonalList';
import { readerHref } from '@/features/bible/navigation';
import { formatRange } from '@/features/bible/reference';
import { usePagedList } from '@/hooks/usePagedList';
import { useRepositories } from '@/hooks/useRepositories';
import { rangeKey, useVerseTexts } from '@/hooks/useVerseTexts';
import { useTheme } from '@/theme';
import { formatActivityDate } from '@/utils/dates';

export default function FavoritesScreen() {
  const router = useRouter();
  const { colors, icons } = useTheme();
  const { annotations } = useRepositories();
  const list = usePagedList((limit, offset) => annotations.listFavorites(limit, offset), [annotations]);
  const ranges = list.items.map((f) => ({ book: f.book, chapter: f.chapter, verseStart: f.verse, verseEnd: f.verse }));
  const texts = useVerseTexts(ranges);

  return (
    <>
      <Stack.Screen options={{ title: 'Favoritos' }} />
      <PersonalList
        list={list}
        keyOf={(f) => f.id}
        emptyArt="favoritos"
        emptyTitle="Nenhum favorito ainda"
        emptyDescription="Toque num versículo durante a leitura e escolha “Favoritar” para guardá-lo aqui."
        renderItem={(f) => {
          const range = { book: f.book, chapter: f.chapter, verseStart: f.verse, verseEnd: f.verse };
          return (
            <PassageCard
              reference={formatRange(range)}
              text={texts[rangeKey(range)]}
              meta={`Favoritado ${formatActivityDate(f.createdAt).toLowerCase()}`}
              leading={<Bookmark size={icons.sizeSmall} color={colors.brand} fill={colors.brand} strokeWidth={2} />}
              onPress={() => router.push(readerHref(f.book, f.chapter, f.verse))}
            />
          );
        }}
      />
    </>
  );
}
