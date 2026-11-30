import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ChevronRight } from 'lucide-react-native';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, EmptyState, ErrorState, LoadingState, ProgressBar, Screen, SectionHeader, TextButton } from '@/components';
import { CoverImage } from '@/features/devotional/components/CoverImage';
import { CATALOG_VERSION, getGuided, KIND_LABEL, passageLabel } from '@/features/explore/catalog';
import { KindBadge, SaveToggle } from '@/features/explore/components/ExploreCards';
import { exploreRoutes } from '@/features/explore/navigation';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { feedback } from '@/services/feedback';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';
import { useTheme } from '@/theme';

/** Detalhe de jornada ou estudo: capa, descrição, referências, etapas, progresso e ações. */
export default function ContentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = getGuided(String(id));
  const router = useRouter();
  const { content } = useRepositories();
  const bump = useUserDataStore((s) => s.bump);
  const showToast = useToastStore((s) => s.show);
  const { colors, radii, spacing } = useTheme();

  const data = useAsyncData(async () => {
    if (!item) return null;
    const [enrollment, done, saved] = await Promise.all([
      content.get(item.kind, item.id),
      content.completedSteps(item.kind, item.id),
      content.isSaved(item.kind, item.id),
    ]);
    return { enrollment, done, saved };
  }, [content, item?.id]);

  if (!item) {
    return (
      <Screen withHeader={false} withTabBar={false}>
        <Stack.Screen options={{ title: 'Explorar' }} />
        <EmptyState title="Conteúdo não encontrado" description="Ele pode ter saído do catálogo. Volte a Explorar." />
        <Button label="Ir para Explorar" onPress={() => router.replace(exploreRoutes.explore)} />
      </Screen>
    );
  }

  const labels = KIND_LABEL[item.kind];
  const unit = item.kind === 'journey' ? 'etapas' : 'lições';
  const e = data.data?.enrollment ?? null;
  const done = data.data?.done ?? new Map<string, string>();
  const doneCount = item.steps.filter((s) => done.has(s.id)).length;
  const after = () => {
    data.reload();
    bump();
  };
  const nextStep = item.steps.find((s) => s.id === e?.currentStepId && !done.has(s.id)) ?? item.steps.find((s) => !done.has(s.id)) ?? item.steps[0]!;

  const startOrContinue = async () => {
    if (!e || e.status === 'ended' || e.status === 'paused') {
      await content.start(item.kind, item.id, CATALOG_VERSION, nextStep.id);
      feedback.light();
      after();
    }
    router.push(exploreRoutes.step(item.id, (e?.status === 'completed' ? item.steps[0]! : nextStep).id));
  };

  const confirmEnd = () =>
    Alert.alert(
      `Encerrar ${labels.singular.toLowerCase()}?`,
      'Você sai desta participação. As etapas concluídas e o que você escreveu no Diário continuam guardados, e você pode começar de novo quando quiser.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Encerrar',
          style: 'destructive',
          onPress: async () => {
            await content.end(item.kind, item.id);
            showToast(`${labels.singular} encerrada`);
            after();
          },
        },
      ],
    );

  const primaryLabel = !e || e.status === 'ended'
    ? e?.status === 'ended'
      ? 'Começar de novo'
      : item.kind === 'journey'
        ? 'Começar jornada'
        : 'Começar estudo'
    : e.status === 'paused'
      ? 'Retomar'
      : e.status === 'completed'
        ? 'Rever desde o início'
        : `Continuar: ${labels.step} ${nextStep.order}`;

  const refs = [...new Set(item.steps.map((s) => passageLabel(s.passage)))];

  return (
    <>
      <Stack.Screen
        options={{
          title: labels.singular,
          headerRight: () => (
            <SaveToggle
              saved={!!data.data?.saved}
              title={item.title}
              onToggle={async () => {
                if (data.data?.saved) {
                  await content.unsave(item.kind, item.id);
                  showToast('Removido dos salvos');
                } else {
                  await content.save(item.kind, item.id);
                  showToast('Salvo em Explorar');
                }
                after();
              }}
            />
          ),
        }}
      />
      <Screen withHeader={false} withTabBar={false}>
        {data.status === 'error' ? (
          <ErrorState title="Não foi possível carregar seu progresso" message="Tente novamente." onRetry={data.reload} />
        ) : data.status === 'loading' && !data.data ? (
          <LoadingState />
        ) : (
          <View style={{ gap: spacing.xl }}>
            <View style={{ borderRadius: radii.sheet, overflow: 'hidden' }}>
              <CoverImage cover={item.cover} min={120} max={190} />
            </View>
            <View style={{ gap: spacing.sm }}>
              <View style={[styles.row, { gap: spacing.sm }]}>
                <KindBadge kind={item.kind} size={28} />
                <AppText variant="eyebrow" color="textSecondary">
                  {labels.singular} · {item.steps.length} {item.steps.length === 1 ? unit.slice(0, -1) : unit}
                  {e?.status === 'paused' ? ' · pausada' : e?.status === 'completed' ? ' · concluída' : ''}
                </AppText>
              </View>
              <AppText variant="editorialTitle" accessibilityRole="header">
                {item.title}
              </AppText>
              <AppText color="textSecondary">{item.description}</AppText>
              {item.goal ? <AppText>{item.goal}</AppText> : null}
              <AppText variant="footnote" color="textSecondary">
                Passagens: {refs.join(' · ')}
              </AppText>
            </View>

            {e && e.status !== 'ended' ? (
              <View style={{ gap: spacing.xs }}>
                <ProgressBar value={doneCount} max={item.steps.length} accessibilityLabel={`${doneCount} de ${item.steps.length} ${unit} concluídas`} />
                <AppText variant="footnote" color="textSecondary">
                  {doneCount} de {item.steps.length} {unit} concluídas
                </AppText>
              </View>
            ) : null}

            <View style={{ gap: spacing.sm }}>
              <Button label={primaryLabel} fullWidth onPress={startOrContinue} />
              <View style={[styles.row, styles.wrap, { gap: spacing.lg }]}>
                {e?.status === 'active' ? (
                  <TextButton
                    label="Pausar"
                    onPress={async () => {
                      await content.pause(item.kind, item.id);
                      showToast(`${labels.singular} pausada; seu progresso está guardado`);
                      after();
                    }}
                  />
                ) : null}
                {e && (e.status === 'active' || e.status === 'paused') ? <TextButton label="Encerrar" onPress={confirmEnd} /> : null}
                {item.kind === 'journey' && e && (e.status === 'active' || e.status === 'paused') && !e.isPrimary ? (
                  <TextButton
                    label="Destacar no Início"
                    onPress={async () => {
                      await content.setPrimary(item.kind, item.id);
                      showToast('Jornada destacada no Início');
                      after();
                    }}
                  />
                ) : null}
              </View>
              {e?.status === 'ended' ? (
                <AppText variant="footnote" color="textSecondary">
                  Você encerrou esta participação. O que concluiu continua guardado.
                </AppText>
              ) : null}
            </View>

            <View style={{ gap: spacing.sm }}>
              <SectionHeader title={item.kind === 'journey' ? 'Etapas' : 'Lições'} />
              <View style={{ backgroundColor: colors.surface, borderRadius: radii.card }}>
                {item.steps.map((s, i) => {
                  const isDone = done.has(s.id);
                  return (
                    <Pressable
                      key={s.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${labels.step} ${s.order}: ${s.title}. ${passageLabel(s.passage)}.${isDone ? ' Concluída.' : ''}`}
                      onPress={() => router.push(exploreRoutes.step(item.id, s.id))}
                      style={({ pressed }) => [
                        styles.row,
                        {
                          padding: spacing.md + 2,
                          gap: spacing.md,
                          backgroundColor: pressed ? colors.pressed : 'transparent',
                          borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth,
                          borderTopColor: colors.separator,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.num,
                          { backgroundColor: isDone ? colors.brand : colors.brandTint },
                        ]}
                      >
                        {isDone ? (
                          <Check size={16} color={colors.textOnBrand} strokeWidth={3} />
                        ) : (
                          <AppText variant="caption" color="brand">
                            {s.order}
                          </AppText>
                        )}
                      </View>
                      <View style={styles.flex}>
                        <AppText variant="bodyStrong">{s.title}</AppText>
                        <AppText variant="footnote" color="textSecondary">
                          {passageLabel(s.passage)}
                        </AppText>
                      </View>
                      <ChevronRight size={18} color={colors.chevron} strokeWidth={2} />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {item.review.pendingFields.length ? (
              <AppText variant="footnote" color="textSecondary">
                Este conteúdo ainda passa por revisão editorial.
              </AppText>
            ) : null}
          </View>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  flex: { flex: 1 },
  num: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
