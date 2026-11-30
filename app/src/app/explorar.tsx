import { useRouter } from 'expo-router';
import { Bookmark, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, ErrorState, Screen, ScreenIntro, SearchField, SectionHeader } from '@/components';
import { DEVOTIONALS } from '@/features/devotional/content';
import { JOURNEYS, PLANS, STUDIES, planChapters, type GuidedContent } from '@/features/explore/catalog';
import { CategoryGrid, ContentCard, FeaturedCard } from '@/features/explore/components/ExploreCards';
import { exploreRoutes } from '@/features/explore/navigation';
import { useExploreState } from '@/features/explore/useExploreState';
import { useTheme } from '@/theme';

const stepsLabel = (c: GuidedContent, done?: number) => {
  const unit = c.kind === 'journey' ? 'etapas' : 'lições';
  return done ? `${done} de ${c.steps.length} ${unit}` : `${c.steps.length} ${c.steps.length === 1 ? unit.slice(0, -1) : unit}`;
};

/**
 * Explorar (Etapa 4): busca, salvos, categorias, destaque e as seções com
 * conteúdo real do catálogo. Progresso e salvos vêm do SQLite da identidade.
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
  const plan = PLANS[0]!;
  const planEnrollment = state.enrollment('plan', plan.id);

  const guidedCard = (c: GuidedContent) => {
    const e = state.enrollment(c.kind, c.id);
    return (
      <ContentCard
        key={c.id}
        kind={c.kind}
        title={c.title}
        description={c.description}
        meta={stepsLabel(c, e && e.status !== 'ended' ? e.completedSteps : undefined)}
        status={e?.status === 'ended' ? null : e?.status}
        onOpen={() => router.push(exploreRoutes.content(c.id))}
      />
    );
  };

  return (
    <Screen withHeader={false} withTabBar={false}>
      <ScreenIntro
        eyebrow="Explore a Palavra"
        title="Explorar"
        description="Encontre uma leitura guiada para o seu momento."
      />
      <View style={{ gap: spacing.xl + 4 }}>
        <View style={{ gap: spacing.sm + 2 }}>
          <SearchField
            placeholder="Buscar jornadas, estudos e devocionais"
            accessibilityHint="Abre a busca de Explorar"
            onPressPlaceholder={() => router.push(exploreRoutes.search)}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Seus salvos, ${savedCount} ${savedCount === 1 ? 'conteúdo' : 'conteúdos'}`}
            onPress={() => router.push(exploreRoutes.saved)}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: pressed ? colors.pressed : colors.surface, borderRadius: radii.card, padding: spacing.md + 2, gap: spacing.md },
            ]}
          >
            <Bookmark size={20} color={colors.brand} strokeWidth={1.8} />
            <AppText variant="bodyStrong" style={styles.flex}>
              Seus salvos
            </AppText>
            <AppText color="textSecondary">{savedCount > 0 ? savedCount : 'Nenhum ainda'}</AppText>
            <ChevronRight size={18} color={colors.chevron} strokeWidth={2} />
          </Pressable>
        </View>

        <CategoryGrid
          entries={[
            { kind: 'journey', count: JOURNEYS.length, onPress: () => router.push(exploreRoutes.category('jornadas')) },
            { kind: 'study', count: STUDIES.length, onPress: () => router.push(exploreRoutes.category('estudos')) },
            { kind: 'plan', count: PLANS.length, onPress: () => router.push(exploreRoutes.category('planos')) },
            { kind: 'devotional', count: DEVOTIONALS.length, onPress: () => router.push(exploreRoutes.category('devocionais')) },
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
            eyebrow={primary ? (primary.status === 'paused' ? 'Sua jornada (pausada)' : 'Sua jornada') : 'Comece por aqui'}
            title={featuredJourney.title}
            description={featuredJourney.description}
            progress={primary ? { done: primary.completedSteps, total: featuredJourney.steps.length } : null}
            action={primary ? (primary.status === 'paused' ? 'Retomar jornada' : 'Continuar jornada') : 'Conhecer a jornada'}
            onPress={() => router.push(exploreRoutes.content(featuredJourney.id))}
          />
        ) : null}

        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Jornadas" />
          {JOURNEYS.map(guidedCard)}
        </View>

        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Estudos bíblicos" />
          {STUDIES.map(guidedCard)}
        </View>

        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Planos de leitura" />
          <ContentCard
            kind="plan"
            title={plan.title}
            description={plan.description}
            meta={
              planEnrollment && planEnrollment.status !== 'ended'
                ? `${planEnrollment.completedSteps.toLocaleString('pt-BR')} de ${planChapters(plan).length.toLocaleString('pt-BR')} capítulos`
                : `${plan.days.length} dias`
            }
            status={planEnrollment?.status === 'ended' ? null : planEnrollment?.status}
            onOpen={() => router.push(exploreRoutes.plan(plan.id))}
          />
        </View>

        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Devocionais" />
          <ContentCard
            kind="devotional"
            title="Catálogo de devocionais"
            description="Os devocionais do ciclo diário, para ler e rever quando quiser."
            meta={`${DEVOTIONALS.length} devocionais`}
            onOpen={() => router.push(exploreRoutes.category('devocionais'))}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
