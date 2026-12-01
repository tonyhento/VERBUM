import { Stack, useRouter } from 'expo-router';
import { BookmarkX } from 'lucide-react-native';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, EmptyState, ErrorState, IconButton, LoadingState } from '@/components';
import { formatRef } from '@/features/bible/reference';
import { getDevotional } from '@/features/devotional/content';
import { getGuided, getPlan, KIND_LABEL } from '@/features/explore/catalog';
import { ContentCard } from '@/features/explore/components/ExploreCards';
import { contentHref, exploreRoutes } from '@/features/explore/navigation';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';
import { useTheme } from '@/theme';

/** Conteúdos salvos de Explorar (diferentes dos favoritos de versículos). */
export default function SavedScreen() {
  const router = useRouter();
  const { content } = useRepositories();
  const bump = useUserDataStore((s) => s.bump);
  const showToast = useToastStore((s) => s.show);
  const { colors, layout, spacing } = useTheme();
  const data = useAsyncData(() => content.listSaved(), [content]);

  const items = (data.data ?? [])
    .map((s) => {
      if (s.contentKind === 'devotional') {
        const d = getDevotional(s.contentId);
        return d ? { ...s, title: d.title, description: d.reflection, meta: formatRef(d.reference) } : null;
      }
      if (s.contentKind === 'plan') {
        const p = getPlan(s.contentId);
        return p ? { ...s, title: p.title, description: p.description, meta: `${p.days.length} dias` } : null;
      }
      const c = getGuided(s.contentId);
      return c ? { ...s, title: c.title, description: c.description, meta: `${c.steps.length} ${c.kind === 'journey' ? 'etapas' : 'lições'}` } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <>
      <Stack.Screen options={{ title: 'Salvos' }} />
      <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
        {data.status === 'error' ? (
          <ErrorState title="Não foi possível carregar os salvos" message="Tente novamente." onRetry={data.reload} />
        ) : data.status === 'loading' && !data.data ? (
          <LoadingState />
        ) : (
          <FlatList
            data={items}
            keyExtractor={(i) => `${i.contentKind}:${i.contentId}`}
            ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
            contentContainerStyle={{ padding: layout.screenPadding, paddingBottom: spacing.huge, flexGrow: 1 }}
            ListHeaderComponent={
              items.length ? (
                <AppText color="textSecondary" style={{ marginBottom: spacing.md }}>
                  Salvar não inicia nada: é só para encontrar depois.
                </AppText>
              ) : undefined
            }
            ListEmptyComponent={
              <View style={{ gap: spacing.lg }}>
                <EmptyState
                  mascot="salvos"
                  title="Nada salvo ainda"
                  description="Toque no marcador de uma jornada, estudo, plano ou devocional para guardá-lo aqui."
                />
                <AppText
                  variant="button"
                  color="brand"
                  style={styles.center}
                  accessibilityRole="button"
                  onPress={() => router.replace(exploreRoutes.explore)}
                >
                  Ir para Explorar
                </AppText>
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.row}>
                <View style={styles.flex}>
                  <ContentCard
                    kind={item.contentKind}
                    title={item.title}
                    description={item.description}
                    meta={item.meta}
                    onOpen={() => router.push(contentHref(item.contentKind, item.contentId))}
                  />
                </View>
                <IconButton
                  icon={BookmarkX}
                  transparent
                  accessibilityLabel={`Remover ${KIND_LABEL[item.contentKind].singular.toLowerCase()} ${item.title} dos salvos`}
                  onPress={async () => {
                    await content.unsave(item.contentKind, item.contentId);
                    showToast('Removido dos salvos');
                    data.reload();
                    bump();
                  }}
                />
              </View>
            )}
          />
        )}
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
});
