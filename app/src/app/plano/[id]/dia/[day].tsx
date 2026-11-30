import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ChevronRight } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, EmptyState, ErrorState, LoadingState } from '@/components';
import { readerHref } from '@/features/bible/navigation';
import { formatChapter } from '@/features/bible/reference';
import { CATALOG_VERSION, currentPlanDay, getPlan, planChapters } from '@/features/explore/catalog';
import { exploreRoutes } from '@/features/explore/navigation';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { feedback } from '@/services/feedback';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';
import { useTheme } from '@/theme';

/**
 * Um dia do plano: capítulos previstos, abrir na Bíblia e marcar cada leitura
 * explicitamente. Dias até o atual podem ser marcados; os seguintes, só
 * consultados (D-045).
 */
export default function PlanDayScreen() {
  const params = useLocalSearchParams<{ id: string; day: string }>();
  const plan = getPlan(String(params.id));
  const dayNumber = Number(params.day);
  const day = plan?.days.find((d) => d.day === dayNumber);
  const router = useRouter();
  const { content } = useRepositories();
  const bump = useUserDataStore((s) => s.bump);
  const showToast = useToastStore((s) => s.show);
  const { colors, layout, radii, spacing } = useTheme();

  const data = useAsyncData(async () => {
    if (!plan) return null;
    const [enrollment, done] = await Promise.all([content.get('plan', plan.id), content.completedSteps('plan', plan.id)]);
    return { enrollment, done };
  }, [content, plan?.id]);

  if (!plan || !day) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: layout.screenPadding }}>
        <Stack.Screen options={{ title: 'Plano' }} />
        <EmptyState title="Dia não encontrado" description="Volte ao plano e escolha um dia." />
        <Button label="Ir para Explorar" onPress={() => router.replace(exploreRoutes.explore)} />
      </SafeAreaView>
    );
  }

  const done = data.data?.done ?? new Map<string, string>();
  const current = currentPlanDay(plan, done);
  const canMark = current === null || day.day <= current;
  const read = day.chapters.filter((c) => done.has(c)).length;
  const all = planChapters(plan);

  const toggle = async (chapterId: string) => {
    const e = data.data?.enrollment;
    if (done.has(chapterId)) {
      await content.uncompleteStep('plan', plan.id, chapterId);
      showToast('Leitura desmarcada');
    } else {
      if (!e || e.status === 'ended' || e.status === 'paused') await content.start('plan', plan.id, CATALOG_VERSION, chapterId);
      await content.setCurrentStep('plan', plan.id, chapterId);
      await content.completeStep('plan', plan.id, chapterId, all);
      feedback.light();
      showToast('Leitura marcada como concluída');
    }
    data.reload();
    bump();
  };

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: `Dia ${day.day} de ${plan.days.length}` }} />
      {data.status === 'error' ? (
        <ErrorState title="Não foi possível carregar o dia" message="Tente novamente." onRetry={data.reload} />
      ) : !data.data ? (
        <LoadingState />
      ) : (
        <ScrollView contentContainerStyle={{ padding: layout.screenPadding, paddingBottom: spacing.huge, gap: spacing.lg }}>
          <View style={{ gap: spacing.xs }}>
            <AppText variant="eyebrow" color="textSecondary">
              {plan.title}
            </AppText>
            <AppText variant="display" accessibilityRole="header" style={{ fontSize: 30, lineHeight: 33 }}>
              Dia {day.day}
            </AppText>
            <AppText color="textSecondary" accessibilityLiveRegion="polite">
              {canMark
                ? `${read} de ${day.chapters.length} capítulos lidos`
                : `Para marcar estes capítulos, conclua primeiro o dia ${current}.`}
            </AppText>
          </View>

          <View style={{ backgroundColor: colors.surface, borderRadius: radii.card }}>
            {day.chapters.map((c, i) => {
              const [book, n] = c.split('.') as [string, string];
              const title = formatChapter(book, Number(n));
              const isRead = done.has(c);
              return (
                <View
                  key={c}
                  style={[
                    styles.row,
                    { borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth, borderTopColor: colors.separator },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Ler ${title}`}
                    onPress={() => router.push(readerHref(book, Number(n)))}
                    style={({ pressed }) => [
                      styles.row,
                      styles.flex,
                      { padding: spacing.md + 2, gap: spacing.md, backgroundColor: pressed ? colors.pressed : 'transparent' },
                    ]}
                  >
                    <View style={styles.flex}>
                      <AppText variant="bodyStrong">{title}</AppText>
                      <AppText variant="footnote" color={isRead ? 'brand' : 'textSecondary'}>
                        {isRead ? 'Concluído' : 'Ler capítulo'}
                      </AppText>
                    </View>
                    <ChevronRight size={18} color={colors.chevron} strokeWidth={2} />
                  </Pressable>
                  {canMark ? (
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityLabel={`Marcar ${title} como lido`}
                      accessibilityState={{ checked: isRead }}
                      onPress={() => toggle(c)}
                      style={({ pressed }) => [
                        styles.check,
                        {
                          backgroundColor: isRead ? colors.brand : colors.brandTint,
                          opacity: pressed ? 0.7 : 1,
                          marginRight: spacing.md,
                        },
                      ]}
                    >
                      <Check size={18} color={isRead ? colors.textOnBrand : colors.brand} strokeWidth={2.6} />
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </View>

          <View style={[styles.row, { gap: spacing.sm }]}>
            {day.day > 1 ? (
              <Button
                label="Dia anterior"
                variant="soft"
                style={styles.flex}
                onPress={() => router.replace(exploreRoutes.planDay(plan.id, day.day - 1))}
              />
            ) : null}
            {day.day < plan.days.length ? (
              <Button
                label="Próximo dia"
                variant="soft"
                style={styles.flex}
                onPress={() => router.replace(exploreRoutes.planDay(plan.id, day.day + 1))}
              />
            ) : null}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  check: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
