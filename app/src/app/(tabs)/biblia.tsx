import { useRouter } from 'expo-router';
import { BookOpen } from 'lucide-react-native';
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
import { BookGrid } from '@/features/bible/components/BookGrid';
import { BOOKS } from '@/features/bible/books';
import { bibleRoutes, readerHref } from '@/features/bible/navigation';
import { formatChapter } from '@/features/bible/reference';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDesktop } from '@/hooks/useDesktop';
import { useRepositories } from '@/hooks/useRepositories';
import { useTheme } from '@/theme';
import type { Testament } from '@/types/bible';
import { formatActivityDate } from '@/utils/dates';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Biblioteca bíblica (2.1): busca, última leitura e livros. */
export default function BibleLibraryScreen() {
  const router = useRouter();
  const { spacing } = useTheme();
  const { reading } = useRepositories();
  const desktop = useDesktop();
  const [testament, setTestament] = useState<Testament>('OT');

  // As marcações (Favoritos, Grifos, Anotações) ficam no Perfil → Suas marcações (D-065).
  const personal = useAsyncData(async () => ({ position: await reading.getPosition() }), [reading]);
  const position = personal.data?.position ?? null;
  const books = BOOKS.filter((b) => b.testament === testament);

  return (
    <Screen wide>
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
          {desktop ? (
            <BookGrid
              books={books}
              onOpen={(code) =>
                router.push(bibleRoutes.book(code as (typeof books)[number]['code']))
              }
            />
          ) : (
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
          )}
        </View>
      </View>
    </Screen>
  );
}
