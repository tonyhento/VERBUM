import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, EmptyState, SearchField } from '@/components';
import { formatRef } from '@/features/bible/reference';
import { DEVOTIONALS, type Devotional } from '@/features/devotional/content';
import {
  CATEGORY_SLUGS,
  JOURNEYS,
  KIND_LABEL,
  PLANS,
  STUDIES,
  planChapters,
  searchCatalog,
  type GuidedContent,
} from '@/features/explore/catalog';
import { ContentCard } from '@/features/explore/components/ExploreCards';
import { exploreRoutes } from '@/features/explore/navigation';
import { useExploreState } from '@/features/explore/useExploreState';
import { useTheme } from '@/theme';

const DESCRIPTION: Record<string, string> = {
  journey: 'Experiências guiadas em etapas, para seguir no seu ritmo.',
  study: 'Leituras com explicações para entender melhor a passagem.',
  plan: 'Leituras organizadas por dias, sem prazo e sem atraso.',
  devotional: 'Os devocionais do ciclo diário, para ler e rever quando quiser.',
};

/** Listagem de uma categoria de Explorar (jornadas, estudos, planos ou devocionais). */
export default function CategoryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const kind = CATEGORY_SLUGS[String(slug)];
  const router = useRouter();
  const { colors, layout, spacing } = useTheme();
  const state = useExploreState();
  const [query, setQuery] = useState('');

  if (!kind) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: layout.screenPadding }}>
        <EmptyState title="Categoria não encontrada" description="Volte a Explorar para escolher uma categoria." />
        <Button label="Ir para Explorar" onPress={() => router.replace(exploreRoutes.explore)} />
      </SafeAreaView>
    );
  }

  const label = KIND_LABEL[kind].plural;
  const guided = kind === 'journey' ? JOURNEYS : kind === 'study' ? STUDIES : [];
  const devotionals = kind === 'devotional' ? (query.trim() ? searchCatalog(query).devotional : DEVOTIONALS) : [];

  const renderGuided = (c: GuidedContent) => {
    const e = state.enrollment(c.kind, c.id);
    const unit = c.kind === 'journey' ? 'etapas' : 'lições';
    return (
      <ContentCard
        kind={c.kind}
        title={c.title}
        description={c.description}
        meta={e && e.status !== 'ended' ? `${e.completedSteps} de ${c.steps.length} ${unit}` : `${c.steps.length} ${c.steps.length === 1 ? unit.slice(0, -1) : unit}`}
        status={e?.status === 'ended' ? null : e?.status}
        onOpen={() => router.push(exploreRoutes.content(c.id))}
      />
    );
  };
  const renderDevotional = (d: Devotional) => {
    const e = state.enrollment('devotional', d.id);
    return (
      <ContentCard
        kind="devotional"
        title={d.title}
        description={d.reflection}
        meta={formatRef(d.reference)}
        status={e?.status === 'completed' ? 'completed' : null}
        onOpen={() => router.push(exploreRoutes.devotional(d.id))}
      />
    );
  };

  const header = (
    <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
      <AppText color="textSecondary">{DESCRIPTION[kind]}</AppText>
      {kind === 'devotional' ? (
        <SearchField
          value={query}
          onChangeText={setQuery}
          onClear={query ? () => setQuery('') : undefined}
          placeholder="Buscar por título, tema ou livro"
          accessibilityLabel="Buscar devocionais"
        />
      ) : null}
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: label }} />
      <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
        {kind === 'devotional' ? (
          <FlatList
            data={devotionals}
            keyExtractor={(d) => d.id}
            renderItem={({ item }) => renderDevotional(item)}
            ListHeaderComponent={header}
            ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
            ListEmptyComponent={
              <EmptyState title="Nenhum devocional encontrado" description={`Nada com “${query.trim()}”. Tente outra palavra.`} />
            }
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: layout.screenPadding, paddingBottom: spacing.huge }}
          />
        ) : (
          <FlatList
            data={kind === 'plan' ? [] : guided}
            keyExtractor={(c) => c.id}
            renderItem={({ item }) => renderGuided(item)}
            ListHeaderComponent={
              <>
                {header}
                {kind === 'plan'
                  ? PLANS.map((p) => {
                      const e = state.enrollment('plan', p.id);
                      return (
                        <ContentCard
                          key={p.id}
                          kind="plan"
                          title={p.title}
                          description={p.description}
                          meta={
                            e && e.status !== 'ended'
                              ? `${e.completedSteps.toLocaleString('pt-BR')} de ${planChapters(p).length.toLocaleString('pt-BR')} capítulos`
                              : `${p.days.length} dias`
                          }
                          status={e?.status === 'ended' ? null : e?.status}
                          onOpen={() => router.push(exploreRoutes.plan(p.id))}
                        />
                      );
                    })
                  : null}
              </>
            }
            ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
            contentContainerStyle={{ padding: layout.screenPadding, paddingBottom: spacing.huge }}
          />
        )}
      </SafeAreaView>
    </>
  );
}
