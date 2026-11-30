import { Stack, useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, ErrorState, LoadingState, ProgressBar, Screen } from '@/components';
import { bibleRoutes } from '@/features/bible/navigation';
import { bibleProgress } from '@/features/progress/engine';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { useTheme } from '@/theme';

/** Progresso de leitura por livro: capítulos únicos marcados como lidos no leitor. */
export default function BibleProgressScreen() {
  const router = useRouter();
  const { colors, radii, spacing } = useTheme();
  const { progress } = useRepositories();
  const data = useAsyncData(async () => bibleProgress(await progress.completedByBook(), await progress.visitsByBook()), [progress]);

  const section = (title: string, testament: 'OT' | 'NT') => {
    const books = data.data?.books.filter((b) => b.testament === testament) ?? [];
    return (
      <View style={{ gap: spacing.sm }}>
        <AppText variant="section" accessibilityRole="header">
          {title}
        </AppText>
        <View style={{ backgroundColor: colors.surface, borderRadius: radii.card, paddingHorizontal: spacing.lg }}>
          {books.map((b, i) => (
            <Pressable
              key={b.book}
              accessibilityRole="button"
              accessibilityLabel={`${b.name}: ${b.completed} de ${b.chapters} capítulos lidos`}
              onPress={() => router.push(bibleRoutes.book(b.book))}
              style={({ pressed }) => [
                styles.row,
                {
                  paddingVertical: spacing.md,
                  gap: spacing.md,
                  borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth,
                  borderColor: colors.separator,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <View style={[styles.flex, { gap: spacing.xs }]}>
                <View style={[styles.row, styles.between]}>
                  <AppText variant="bodyStrong">{b.name}</AppText>
                  <AppText variant="footnote" color={b.completed === b.chapters ? 'brand' : 'textSecondary'}>
                    {b.completed === b.chapters ? 'Lido' : `${b.completed} de ${b.chapters}`}
                  </AppText>
                </View>
                {b.completed > 0 ? <ProgressBar value={b.completed} max={b.chapters} accessibilityLabel={`${b.completed} de ${b.chapters}`} /> : null}
              </View>
              <ChevronRight size={16} color={colors.chevron} strokeWidth={2} />
            </Pressable>
          ))}
        </View>
      </View>
    );
  };

  return (
    <Screen withHeader={false} withTabBar={false}>
      <Stack.Screen options={{ title: 'Leitura por livro' }} />
      {data.status === 'loading' && !data.data ? (
        <LoadingState />
      ) : data.status === 'error' && !data.data ? (
        <ErrorState title="Não foi possível carregar o progresso" message="Tente novamente." onRetry={data.reload} />
      ) : data.data ? (
        <View style={{ gap: spacing.xl }}>
          <AppText color="textSecondary">
            Conta cada capítulo uma vez, quando você toca em “Marcar como lido” no leitor. Abrir ou reler não muda o total.
          </AppText>
          {section('Antigo Testamento', 'OT')}
          {section('Novo Testamento', 'NT')}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
  flex: { flex: 1 },
});
