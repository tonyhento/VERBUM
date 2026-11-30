import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useEffect, useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, EmptyState, ErrorState, LoadingState, TextButton } from '@/components';
import { VerseItem } from '@/features/bible/components/VerseItem';
import { readerHref } from '@/features/bible/navigation';
import { passageText } from '@/features/bible/quote';
import { useReaderAppearance } from '@/features/bible/useReaderAppearance';
import { useVerseActions } from '@/features/bible/useVerseActions';
import { JournalNoteBox } from '@/features/devotional/components/JournalNoteBox';
import { CATALOG_VERSION, getGuided, KIND_LABEL, passageLabel } from '@/features/explore/catalog';
import { exploreRoutes } from '@/features/explore/navigation';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { feedback } from '@/services/feedback';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';
import { useTheme } from '@/theme';

/**
 * Etapa de jornada ou lição de estudo: passagem do SQLite (com as ações do
 * leitor), explicação editorial quando existir, pergunta para refletir e
 * conclusão explícita. Abrir a etapa só registra onde o usuário está.
 */
export default function ContentStepScreen() {
  const params = useLocalSearchParams<{ id: string; step: string }>();
  const item = getGuided(String(params.id));
  const step = item?.steps.find((s) => s.id === `${item.id}/${params.step}`);
  const router = useRouter();
  const repos = useRepositories();
  const bump = useUserDataStore((s) => s.bump);
  const showToast = useToastStore((s) => s.show);
  const { colors, layout, radii, spacing } = useTheme();
  const appearance = useReaderAppearance();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const data = useAsyncData(async () => {
    if (!item || !step) return null;
    const p = step.passage;
    const sourceRef = `${item.kind}:${item.id}/${step.id}`;
    const [verses, annotations, enrollment, done, reflection] = await Promise.all([
      repos.bible.getVerseRange(p.book, p.chapter, p.verseStart, p.verseEnd),
      repos.annotations.getChapter(p.book, p.chapter),
      repos.content.get(item.kind, item.id),
      repos.content.completedSteps(item.kind, item.id),
      repos.journal.findBySourceRef(sourceRef, 'reflection', 'plan'),
    ]);
    return { verses, annotations, enrollment, done, reflection, sourceRef };
  }, [repos, item?.id, step?.id]);

  const verseActions = useVerseActions({
    book: step?.passage.book,
    chapter: step?.passage.chapter ?? 0,
    verses: data.data?.verses ?? [],
    annotations: data.data?.annotations,
    reload: data.reload,
  });

  // Registra a etapa atual de quem já participa (retomada). Não conclui nada.
  const enrolled = data.data?.enrollment && data.data.enrollment.status !== 'ended';
  useEffect(() => {
    if (!item || !step || !enrolled) return;
    repos.content.setCurrentStep(item.kind, item.id, step.id).catch(() => undefined);
  }, [repos, item, step, enrolled]);

  if (!item || !step) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background, padding: layout.screenPadding }]}>
        <Stack.Screen options={{ title: 'Etapa' }} />
        <EmptyState title="Etapa não encontrada" description="Volte e escolha uma etapa da lista." />
        <Button label="Ir para Explorar" onPress={() => router.replace(exploreRoutes.explore)} />
      </SafeAreaView>
    );
  }

  const labels = KIND_LABEL[item.kind];
  const index = item.steps.indexOf(step);
  const prev = item.steps[index - 1];
  const next = item.steps[index + 1];
  const isDone = !!data.data?.done.has(step.id);
  const allIds = item.steps.map((s) => s.id);

  const complete = async () => {
    const current = data.data?.enrollment;
    if (!current || current.status === 'ended' || current.status === 'paused') {
      await repos.content.start(item.kind, item.id, CATALOG_VERSION, step.id);
    }
    const after = await repos.content.completeStep(item.kind, item.id, step.id, allIds);
    feedback.success();
    if (after?.status === 'completed' && current?.status !== 'completed') {
      showToast(item.kind === 'journey' ? 'Jornada concluída' : 'Estudo concluído');
    } else {
      showToast(`${labels.step} concluída`);
    }
    data.reload();
    bump();
    if (next) router.replace(exploreRoutes.step(item.id, next.id));
    else router.back();
  };

  const go = (target: typeof step) => router.replace(exploreRoutes.step(item.id, target.id));

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={[styles.root, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: `${labels.step} ${step.order} de ${item.steps.length}` }} />
      {data.status === 'error' ? (
        <ErrorState title="Não foi possível abrir esta etapa" message="Tente novamente." onRetry={data.reload} />
      ) : !data.data ? (
        <LoadingState />
      ) : (
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: layout.screenPadding,
            paddingBottom: verseActions.selection ? 380 : spacing.huge,
            gap: spacing.lg,
            maxWidth: layout.readingMaxWidth,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <View style={{ gap: spacing.xs }}>
            <AppText variant="eyebrow" color="textSecondary">
              {item.title} · {labels.step} {step.order}
            </AppText>
            <AppText variant="display" accessibilityRole="header" style={{ fontSize: 30, lineHeight: 33 }}>
              {step.title}
            </AppText>
          </View>

          {step.intro ? <AppText>{step.intro}</AppText> : null}

          <View style={{ backgroundColor: colors.brandTint, borderRadius: radii.card, padding: spacing.lg + 2, gap: spacing.sm }}>
            <AppText variant="eyebrow" color="textSecondary">
              Passagem
            </AppText>
            <AppText variant="title">{passageLabel(step.passage)}</AppText>
            <View>
              {data.data.verses.map((v) => (
                <VerseItem
                  key={v.verse}
                  verse={v.verse}
                  text={v.text}
                  appearance={appearance}
                  highlight={data.data?.annotations.highlights.get(v.verse)}
                  favorite={data.data?.annotations.favorites.has(v.verse)}
                  hasNote={verseActions.notedVerses.has(v.verse)}
                  selected={verseActions.isSelected(v.verse)}
                  onPress={verseActions.onVersePress}
                />
              ))}
            </View>
            <TextButton
              label="Abrir na Bíblia"
              onPress={() => router.push(readerHref(step.passage.book, step.passage.chapter, step.passage.verseStart))}
            />
          </View>

          {step.explanation ? (
            <View style={{ backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg + 2, gap: spacing.sm }}>
              <AppText variant="eyebrow" color="textSecondary">
                Explicação
              </AppText>
              <AppText>{step.explanation}</AppText>
            </View>
          ) : null}

          {step.question ? (
            <View style={{ backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg + 2, gap: spacing.md }}>
              <AppText variant="title">Para refletir</AppText>
              <AppText color="textSecondary">{step.question}</AppText>
              <JournalNoteBox
                label="Sua resposta (opcional)"
                placeholder="Escreva, se quiser. Fica guardado no Diário."
                saveLabel="Salvar no Diário"
                saved={data.data.reflection?.body ?? null}
                onSave={async (body) => {
                  await repos.journal.upsertFromDevotional({
                    source: 'plan',
                    sourceRef: data.data!.sourceRef,
                    kind: 'reflection',
                    body,
                    range: { book: step.passage.book, chapter: step.passage.chapter, verseStart: step.passage.verseStart, verseEnd: step.passage.verseEnd },
                    quotedText: passageText(data.data!.verses),
                  });
                  feedback.success();
                  showToast('Reflexão salva no Diário');
                  data.reload();
                  bump();
                }}
              />
            </View>
          ) : null}

          <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
            {isDone ? (
              <View style={[styles.row, { gap: spacing.sm }]} accessible accessibilityLabel={`${labels.step} concluída`}>
                <Check size={18} color={colors.brand} strokeWidth={2.6} />
                <AppText variant="bodyStrong" color="brand">
                  {labels.step} concluída
                </AppText>
              </View>
            ) : (
              <Button label={`Concluir ${labels.step.toLowerCase()}`} fullWidth onPress={complete} />
            )}
            <View style={[styles.row, { gap: spacing.sm }]}>
              {prev ? <Button label="Anterior" variant="soft" style={styles.flex} onPress={() => go(prev)} /> : null}
              {next ? (
                <Button
                  label={`Próxima ${labels.step.toLowerCase()}`}
                  variant="soft"
                  style={styles.flex}
                  onPress={() => go(next)}
                />
              ) : null}
            </View>
          </View>
        </ScrollView>
      )}
      {verseActions.sheets}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
