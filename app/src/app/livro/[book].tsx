import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';

import { AppText, EmptyState, Screen, ScreenIntro } from '@/components';
import { getBook } from '@/features/bible/books';
import { ChapterGrid } from '@/features/bible/components/ChapterGrid';
import { readerHref } from '@/features/bible/navigation';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { useTheme } from '@/theme';

/** Seleção de capítulo de um livro (2.1). Toque abre o leitor direto. */
export default function BookScreen() {
  const { book: code } = useLocalSearchParams<{ book: string }>();
  const book = getBook(code ?? '');
  const router = useRouter();
  const { spacing } = useTheme();
  const { reading } = useRepositories();

  const progress = useAsyncData(async () => {
    if (!book) return null;
    const [completed, visited, position] = await Promise.all([
      reading.completedChapters(book.code),
      reading.visitedChapters(book.code),
      reading.getPosition(),
    ]);
    return {
      completed,
      visited,
      current: position?.book === book.code ? position.chapter : undefined,
    };
  }, [reading, book?.code]);

  if (!book) {
    return (
      <Screen withHeader={false} withTabBar={false}>
        <EmptyState title="Livro não encontrado" description="Volte e escolha um livro da lista." />
      </Screen>
    );
  }

  const done = progress.data?.completed.size ?? 0;
  return (
    <>
      <Stack.Screen options={{ title: book.name }} />
      <Screen withHeader={false} withTabBar={false}>
        <ScreenIntro
          eyebrow={book.testament === 'OT' ? 'Antigo Testamento' : 'Novo Testamento'}
          title={book.name}
          description="Escolha um capítulo"
        />
        <View style={{ gap: spacing.lg }}>
          <ChapterGrid
            count={book.chapters}
            itemLabel="Capítulo"
            current={progress.data?.current}
            completed={progress.data?.completed}
            visited={progress.data?.visited}
            onSelect={(chapter) => router.push(readerHref(book.code, chapter))}
          />
          {done > 0 ? (
            <AppText variant="footnote" color="textSecondary">
              {`${done} de ${book.chapters} ${book.chapters === 1 ? 'capítulo marcado' : 'capítulos marcados'} como lido.`}
            </AppText>
          ) : null}
        </View>
      </Screen>
    </>
  );
}
