import { useRouter } from 'expo-router';
import { Bookmark, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, ErrorState, Screen, ScreenIntro } from '@/components';
import { DEVOTIONALS } from '@/features/devotional/content';
import { JOURNEYS, PLANS, STUDIES } from '@/features/explore/catalog';
import { CategoryGrid, FeaturedCard } from '@/features/explore/components/ExploreCards';
import { exploreRoutes } from '@/features/explore/navigation';
import { useExploreState } from '@/features/explore/useExploreState';
import { useTheme } from '@/theme';

/**
 * Explorar (Etapa 4, simplificado em 30/11/2026 — D-059): seus salvos, as quatro
 * categorias e o destaque ("Comece por aqui" / sua jornada). Cada categoria abre a
 * lista completa. Progresso e salvos vêm do SQLite da identidade.
 */
export default function ExploreScreen() {
  const router = useRouter();
  const { colors, radii, spacing } = useTheme();
  const state = useExploreState();
  const primary = state.data?.primary ?? null;
  const featuredJourney = primary
    ? JOURNEYS.find((j) => j.id === primary.contentId)
    : JOURNEYS.find((j) => state.enrollment('journey', j.id)?.status !== 'completed');
  const savedCount = state.data?.saved.length ?? 0;
  return (
    <Screen withHeader={false} withTabBar={false}>
      <ScreenIntro
        eyebrow="Explore a Palavra"
        title="Explorar"
        description="Encontre uma leitura guiada para o seu momento."
      />
      <View style={{ gap: spacing.xl + 4 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Seus salvos, ${savedCount} ${savedCount === 1 ? 'conteúdo' : 'conteúdos'}`}
          onPress={() => router.push(exploreRoutes.saved)}
          style={({ pressed }) => [
            styles.row,
            {
              backgroundColor: pressed ? colors.pressed : colors.surface,
              borderRadius: radii.card,
              padding: spacing.md + 2,
              gap: spacing.md,
            },
          ]}
        >
          <Bookmark size={20} color={colors.brand} strokeWidth={1.8} />
          <AppText variant="bodyStrong" style={styles.flex}>
            Seus salvos
          </AppText>
          <AppText color="textSecondary">{savedCount > 0 ? savedCount : 'Nenhum ainda'}</AppText>
          <ChevronRight size={18} color={colors.chevron} strokeWidth={2} />
        </Pressable>

        <CategoryGrid
          entries={[
            {
              kind: 'journey',
              count: JOURNEYS.length,
              onPress: () => router.push(exploreRoutes.category('jornadas')),
            },
            {
              kind: 'study',
              count: STUDIES.length,
              onPress: () => router.push(exploreRoutes.category('estudos')),
            },
            {
              kind: 'plan',
              count: PLANS.length,
              onPress: () => router.push(exploreRoutes.category('planos')),
            },
            {
              kind: 'devotional',
              count: DEVOTIONALS.length,
              onPress: () => router.push(exploreRoutes.category('devocionais')),
            },
          ]}
        />

        {state.status === 'error' ? (
          <ErrorState
            title="Não foi possível carregar seu progresso"
            message="Os conteúdos continuam disponíveis. Tente novamente."
            onRetry={state.reload}
          />
        ) : null}

        {featuredJourney ? (
          <FeaturedCard
            kind="journey"
            cover={featuredJourney.cover}
            eyebrow={
              primary
                ? primary.status === 'paused'
                  ? 'Sua jornada (pausada)'
                  : 'Sua jornada'
                : 'Comece por aqui'
            }
            title={featuredJourney.title}
            description={featuredJourney.description}
            progress={
              primary ? { done: primary.completedSteps, total: featuredJourney.steps.length } : null
            }
            action={
              primary
                ? primary.status === 'paused'
                  ? 'Retomar jornada'
                  : 'Continuar jornada'
                : 'Conhecer a jornada'
            }
            onPress={() => router.push(exploreRoutes.content(featuredJourney.id))}
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
