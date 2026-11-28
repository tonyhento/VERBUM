import { useRouter } from 'expo-router';
import { BookOpen, Bookmark, Highlighter, StickyNote } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import {
  AppText,
  ListGroup,
  ListItem,
  Screen,
  ScreenIntro,
  SearchField,
  SectionHeader,
  SegmentedControl,
} from '@/components';
import { BOOKS } from '@/features/bible/books';
import { bibleRoutes, readerHref } from '@/features/bible/navigation';
import { formatChapter } from '@/features/bible/reference';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { useTheme } from '@/theme';
import type { Testament } from '@/types/bible';
import { formatActivityDate } from '@/utils/dates';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Biblioteca bíblica (2.1): busca, última leitura, marcações pessoais e livros. */
export default function BibleLibraryScreen() {
  const router = useRouter();
  const { spacing } = useTheme();
  const { annotations, reading } = useRepositories();
  const [testament, setTestament] = useState<Testament>('OT');

  const personal = useAsyncData(async () => {
    const [position, counts] = await Promise.all([reading.getPosition(), annotations.counts()]);
    return { position, counts };
  }, [annotations, reading]);
  const position = personal.data?.position ?? null;
  const counts = personal.data?.counts;
  const books = BOOKS.filter((b) => b.testament === testament);

  return (
    <Screen>
      <ScreenIntro title="Bíblia" />
      <View style={{ gap: spacing.xxl }}>
        <SearchField
          placeholder="Livro, referência ou palavra"
          onPressPlaceholder={() => router.push(bibleRoutes.search)}
        />

        {position ? (
          <View>
            <SectionHeader title="Continuar leitura" />
            <ListGroup>
              <ListItem
                icon={BookOpen}
                title={formatChapter(position.book, position.chapter)}
                subtitle={`Versículo ${position.verse} · ${formatActivityDate(position.updatedAt)}`}
                onPress={() =>
                  router.push(readerHref(position.book, position.chapter, position.verse))
                }
              />
            </ListGroup>
          </View>
        ) : personal.status === 'ready' ? (
          <AppText color="textSecondary">
            Escolha um livro abaixo para começar. Sua última leitura aparecerá aqui.
          </AppText>
        ) : null}

        <View>
          <SectionHeader title="Suas marcações" />
          <ListGroup>
            <ListItem
              icon={Bookmark}
              title="Favoritos"
              subtitle={
                counts
                  ? counts.favorites
                    ? plural(counts.favorites, 'versículo', 'versículos')
                    : 'Nenhum ainda'
                  : ' '
              }
              onPress={() => router.push(bibleRoutes.favorites)}
            />
            <ListItem
              icon={Highlighter}
              tone="warm"
              title="Grifos"
              subtitle={
                counts
                  ? counts.highlights
                    ? plural(counts.highlights, 'versículo', 'versículos')
                    : 'Nenhum ainda'
                  : ' '
              }
              onPress={() => router.push(bibleRoutes.highlights)}
            />
            <ListItem
              icon={StickyNote}
              title="Anotações"
              subtitle={
                counts
                  ? counts.notes
                    ? plural(counts.notes, 'anotação', 'anotações')
                    : 'Nenhuma ainda'
                  : ' '
              }
              onPress={() => router.push(bibleRoutes.notes)}
            />
          </ListGroup>
        </View>

        <View style={{ gap: spacing.md }}>
          <SegmentedControl
            accessibilityLabel="Testamento"
            value={testament}
            onChange={setTestament}
            options={[
              { value: 'OT', label: 'Antigo Testamento' },
              { value: 'NT', label: 'Novo Testamento' },
            ]}
          />
          <ListGroup>
            {books.map((book) => (
              <ListItem
                key={book.code}
                title={book.name}
                subtitle={plural(book.chapters, 'capítulo', 'capítulos')}
                onPress={() => router.push(bibleRoutes.book(book.code))}
              />
            ))}
          </ListGroup>
        </View>
      </View>
    </Screen>
  );
}
