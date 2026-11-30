import { Stack, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, EmptyState, ErrorState, SearchField, SectionHeader } from '@/components';
import { formatRef } from '@/features/bible/reference';
import { KIND_LABEL, searchCatalog, type SearchResults } from '@/features/explore/catalog';
import { ContentCard } from '@/features/explore/components/ExploreCards';
import { contentHref } from '@/features/explore/navigation';
import { useTheme } from '@/theme';

/** Busca local de Explorar (independente da busca das Escrituras). */
export default function ExploreSearchScreen() {
  const router = useRouter();
  const { colors, layout, spacing } = useTheme();
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setQuery(input.trim()), 200);
    return () => clearTimeout(t);
  }, [input]);

  const outcome = useMemo((): { results: SearchResults | null; error: boolean } => {
    if (!query) return { results: null, error: false };
    try {
      return { results: searchCatalog(query), error: false };
    } catch {
      return { results: null, error: true };
    }
  }, [query]);
  const results = outcome.results;
  const total = results ? Object.values(results).reduce((n, list) => n + list.length, 0) : 0;

  return (
    <>
      <Stack.Screen options={{ title: 'Buscar em Explorar' }} />
      <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ paddingHorizontal: layout.screenPadding, paddingTop: spacing.md }}>
          <SearchField
            value={input}
            onChangeText={setInput}
            onClear={input ? () => setInput('') : undefined}
            placeholder="Título, tema, livro da Bíblia"
            accessibilityLabel="Buscar em Explorar"
            autoFocus
          />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: layout.screenPadding, paddingBottom: spacing.huge, gap: spacing.xl }}
        >
          {!query ? (
            <AppText color="textSecondary">
              Busque jornadas, estudos, planos e devocionais pelo título, pelo tema ou por um livro da Bíblia, como “Marcos”.
            </AppText>
          ) : outcome.error ? (
            <ErrorState title="Não foi possível buscar" message="Tente outra palavra." onRetry={() => setQuery(input.trim())} />
          ) : total === 0 ? (
            <EmptyState title="Nada encontrado" description={`Nenhum conteúdo com “${query}”. Tente outra palavra ou o nome de um livro.`} />
          ) : (
            (['journey', 'study', 'plan', 'devotional'] as const).map((kind) => {
              const list = results?.[kind] ?? [];
              if (list.length === 0) return null;
              return (
                <View key={kind} style={{ gap: spacing.md }}>
                  <SectionHeader title={`${KIND_LABEL[kind].plural} (${list.length})`} />
                  {list.map((c) =>
                    'reflection' in c ? (
                      <ContentCard
                        key={c.id}
                        kind="devotional"
                        title={c.title}
                        description={c.reflection}
                        meta={formatRef(c.reference)}
                        onOpen={() => router.push(contentHref('devotional', c.id))}
                      />
                    ) : (
                      <ContentCard
                        key={c.id}
                        kind={c.kind}
                        title={c.title}
                        description={c.description}
                        meta={'days' in c ? `${c.days.length} dias` : `${c.steps.length} ${c.kind === 'journey' ? 'etapas' : 'lições'}`}
                        onOpen={() => router.push(contentHref(c.kind, c.id))}
                      />
                    ),
                  )}
                </View>
              );
            })
          )}
        </ScrollView>
      </SafeAreaView>
    </>
  );
}
