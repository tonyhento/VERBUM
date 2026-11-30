import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ChevronRight } from 'lucide-react-native';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, EmptyState, ErrorState, LoadingState, ProgressBar, TextButton } from '@/components';
import { CoverImage } from '@/features/devotional/components/CoverImage';
import { CATALOG_VERSION, chaptersLabel, currentPlanDay, getPlan, planChapters } from '@/features/explore/catalog';
import { KindBadge, SaveToggle } from '@/features/explore/components/ExploreCards';
import { exploreRoutes } from '@/features/explore/navigation';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';
import { useTheme } from '@/theme';

/** Plano de leitura: progresso real, dia atual e os 365 dias, no ritmo de cada um (D-045). */
export default function PlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const plan = getPlan(String(id));
  const router = useRouter();
  const { content } = useRepositories();
  const bump = useUserDataStore((s) => s.bump);
  const showToast = useToastStore((s) => s.show);
  const { colors, layout, radii, spacing } = useTheme();

  const data = useAsyncData(async () => {
    if (!plan) return null;
    const [enrollment, done, saved] = await Promise.all([
      content.get('plan', plan.id),
      content.completedSteps('plan', plan.id),
      content.isSaved('plan', plan.id),
    ]);
    return { enrollment, done, saved };
  }, [content, plan?.id]);

  if (!plan) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: layout.screenPadding }}>
        <EmptyState title="Plano não encontrado" description="Volte a Explorar para escolher um plano." />
        <Button label="Ir para Explorar" onPress={() => router.replace(exploreRoutes.explore)} />
      </SafeAreaView>
    );
  }

  const done = data.data?.done ?? new Map<string, string>();
  const e = data.data?.enrollment ?? null;
  const total = planChapters(plan).length;
  const daysDone = plan.days.filter((d) => d.chapters.every((c) => done.has(c))).length;
  const current = currentPlanDay(plan, done);
  const after = () => {
    data.reload();
    bump();
  };
  const startOrContinue = async () => {
    if (!e || e.status !== 'active') {
      if (e?.status !== 'completed') await content.start('plan', plan.id, CATALOG_VERSION, plan.days[(current ?? 1) - 1]?.chapters[0] ?? null);
      after();
    }
    router.push(exploreRoutes.planDay(plan.id, current ?? 1));
  };
  const label = !e || e.status === 'ended'
    ? e?.status === 'ended'
      ? 'Começar de novo'
      : 'Começar plano'
    : e.status === 'paused'
      ? 'Retomar plano'
      : e.status === 'completed'
        ? 'Rever o plano'
        : `Continuar no dia ${current ?? 1}`;

  const header = (
    <View style={{ gap: spacing.xl, paddingBottom: spacing.lg }}>
      <View style={{ borderRadius: radii.sheet, overflow: 'hidden' }}>
        <CoverImage cover={plan.cover} min={110} max={160} />
      </View>
      <View style={{ gap: spacing.sm }}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <KindBadge kind="plan" size={28} />
          <AppText variant="eyebrow" color="textSecondary">
            Plano de leitura · {plan.days.length} dias{e?.status === 'paused' ? ' · pausado' : ''}
          </AppText>
        </View>
        <AppText variant="editorialTitle" accessibilityRole="header">
          {plan.title}
        </AppText>
        <AppText color="textSecondary">{plan.description} No seu ritmo, sem datas nem atrasos.</AppText>
      </View>

      <View style={{ backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg + 2, gap: spacing.sm }}>
        <AppText variant="title">Seu progresso</AppText>
        <AppText color="textSecondary">
          {daysDone} de {plan.days.length} dias concluídos · {done.size.toLocaleString('pt-BR')} de {total.toLocaleString('pt-BR')} capítulos
        </AppText>
        <ProgressBar value={done.size} max={total} accessibilityLabel={`${done.size} de ${total} capítulos lidos`} />
      </View>

      <View style={{ gap: spacing.sm }}>
        <Button label={label} fullWidth onPress={startOrContinue} />
        <View style={[styles.row, { gap: spacing.lg }]}>
          {e?.status === 'active' ? (
            <TextButton
              label="Pausar"
              onPress={async () => {
                await content.pause('plan', plan.id);
                showToast('Plano pausado; seu progresso está guardado');
                after();
              }}
            />
          ) : null}
          {e && (e.status === 'active' || e.status === 'paused') ? (
            <TextButton
              label="Encerrar"
              onPress={() =>
                Alert.alert(
                  'Encerrar plano?',
                  'Você sai do plano. Os capítulos marcados continuam guardados, e você pode recomeçar quando quiser.',
                  [
                    { text: 'Cancelar', style: 'cancel' },
                    {
                      text: 'Encerrar',
                      style: 'destructive',
                      onPress: async () => {
                        await content.end('plan', plan.id);
                        showToast('Plano encerrado');
                        after();
                      },
                    },
                  ],
                )
              }
            />
          ) : null}
        </View>
      </View>
      <AppText variant="section" accessibilityRole="header">
        Dias
      </AppText>
    </View>
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Plano',
          headerRight: () => (
            <SaveToggle
              saved={!!data.data?.saved}
              title={plan.title}
              onToggle={async () => {
                if (data.data?.saved) await content.unsave('plan', plan.id);
                else await content.save('plan', plan.id);
                showToast(data.data?.saved ? 'Removido dos salvos' : 'Salvo em Explorar');
                after();
              }}
            />
          ),
        }}
      />
      <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
        {data.status === 'error' ? (
          <ErrorState title="Não foi possível carregar o plano" message="Tente novamente." onRetry={data.reload} />
        ) : !data.data ? (
          <LoadingState />
        ) : (
          <FlatList
            data={plan.days}
            keyExtractor={(d) => String(d.day)}
            ListHeaderComponent={header}
            initialNumToRender={12}
            contentContainerStyle={{ padding: layout.screenPadding, paddingBottom: spacing.huge }}
            renderItem={({ item: d }) => {
              const read = d.chapters.filter((c) => done.has(c)).length;
              const complete = read === d.chapters.length;
              const isCurrent = d.day === current;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Dia ${d.day}: ${chaptersLabel(d.chapters)}. ${complete ? 'Concluído' : `${read} de ${d.chapters.length} lidos`}${isCurrent ? '. Dia atual' : ''}`}
                  onPress={() => router.push(exploreRoutes.planDay(plan.id, d.day))}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      paddingVertical: spacing.md,
                      paddingHorizontal: spacing.md + 2,
                      gap: spacing.md,
                      backgroundColor: pressed ? colors.pressed : isCurrent ? colors.brandTint : colors.surface,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.separator,
                    },
                  ]}
                >
                  <View style={[styles.dayNum, { backgroundColor: complete ? colors.brand : 'transparent', borderColor: complete ? colors.brand : colors.separator }]}>
                    {complete ? (
                      <Check size={15} color={colors.textOnBrand} strokeWidth={3} />
                    ) : (
                      <AppText variant="caption" color={isCurrent ? 'brand' : 'textSecondary'}>
                        {d.day}
                      </AppText>
                    )}
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">Dia {d.day}</AppText>
                    <AppText variant="footnote" color="textSecondary" numberOfLines={1}>
                      {chaptersLabel(d.chapters)}
                      {!complete && read > 0 ? ` · ${read} de ${d.chapters.length}` : ''}
                    </AppText>
                  </View>
                  <ChevronRight size={18} color={colors.chevron} strokeWidth={2} />
                </Pressable>
              );
            }}
          />
        )}
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  dayNum: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
