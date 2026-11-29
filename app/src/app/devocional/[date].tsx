import { useLocalSearchParams, useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, EmptyState, ErrorState, IconButton, LoadingState, ProgressBar } from '@/components';
import { readerHref } from '@/features/bible/navigation';
import { useReaderAppearance } from '@/features/bible/useReaderAppearance';
import { useVerseActions } from '@/features/bible/useVerseActions';
import {
  CONTENT_VERSION,
  DEVOTIONAL_STEPS,
  devotionalForDate,
  getDevotional,
  STEP_LABELS,
  stepIndex,
  type DevotionalStep,
} from '@/features/devotional/content';
import {
  CompletionView,
  PrayerStep,
  ReadingStep,
  ReflectionStep,
  WordStep,
} from '@/features/devotional/components/DevotionalSteps';
import { editorialDate } from '@/features/devotional/editorialDate';
import { isFuture } from '@/features/devotional/week';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { feedback } from '@/services/feedback';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';
import { useTheme } from '@/theme';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isRealDate = (d: string) => DATE.test(d) && new Date(`${d}T12:00:00Z`).toISOString().slice(0, 10) === d;

/**
 * Experiência imersiva do devocional (sem a barra de abas): Palavra, Leitura,
 * Reflexão e Oração. A etapa alcançada é gravada a cada passo (D-040), então
 * sair e voltar retoma de onde parou; concluir é permanente e idempotente.
 */
export default function DevotionalScreen() {
  const params = useLocalSearchParams<{ date: string; etapa?: string }>();
  const date = String(params.date ?? '');
  const today = editorialDate();
  const valid = isRealDate(date) && !isFuture(date, today);
  const router = useRouter();
  const repos = useRepositories();
  const bump = useUserDataStore((s) => s.bump);
  const showToast = useToastStore((s) => s.show);
  const { colors, layout, spacing, motion } = useTheme();
  const appearance = useReaderAppearance();

  const data = useAsyncData(async () => {
    if (!valid) return null;
    const planned = devotionalForDate(date);
    const session = await repos.devotional.open(date, planned.id, CONTENT_VERSION);
    // A sessão guarda o devocional do dia em que foi aberta (D-041).
    const devotional = getDevotional(session.devotionalId) ?? planned;
    const sourceRef = `${devotional.id}@${date}`;
    const { reading, reference } = devotional;
    const [central, verses, annotations, reflection, prayer] = await Promise.all([
      repos.bible.getVerse(reference),
      repos.bible.getVerseRange(reading.book, reading.chapter, reading.verseStart, reading.verseEnd),
      repos.annotations.getChapter(reading.book, reading.chapter),
      repos.journal.findBySourceRef(sourceRef, 'reflection'),
      repos.journal.findBySourceRef(sourceRef, 'prayer'),
    ]);
    return { session, devotional, sourceRef, central, verses, annotations, reflection, prayer };
  }, [repos, date, valid]);

  // Etapa inicial: a etapa salva (retomada) ou Palavra ao revisitar um dia concluído.
  const [step, setStep] = useState<DevotionalStep>('word');
  const [finished, setFinished] = useState(false);
  const [initialized, setInitialized] = useState(false);
  if (!initialized && data.data) {
    setInitialized(true);
    const requested = DEVOTIONAL_STEPS.find((s) => s === params.etapa);
    setStep(requested ?? (data.data.session.completedAt ? 'word' : data.data.session.currentStep));
  }

  // Transição suave entre etapas (sem animação com "reduzir movimento").
  const [fade] = useState(() => new Animated.Value(1));
  const reduceMotion = useRef(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        reduceMotion.current = v;
      })
      .catch(() => undefined);
  }, []);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const changeStep = useCallback(
    (next: DevotionalStep) => {
      setStep(next);
      setFinished(false);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      if (!reduceMotion.current) {
        fade.setValue(0);
        Animated.timing(fade, { toValue: 1, duration: motion.base, useNativeDriver: true }).start();
      }
      repos.devotional
        .goTo(date, next)
        .then(() => bump())
        .catch(() => undefined);
    },
    [fade, motion.base, repos, date, bump],
  );

  const devotional = data.data?.devotional;
  const verseActions = useVerseActions({
    book: devotional?.reading.book,
    chapter: devotional?.reading.chapter ?? 0,
    verses: data.data?.verses ?? [],
    annotations: data.data?.annotations,
    reload: data.reload,
  });

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const saveJournal = (kind: 'reflection' | 'prayer') => async (body: string) => {
    if (!data.data || !devotional) return;
    const { reference } = devotional;
    await repos.journal.upsertFromDevotional({
      sourceRef: data.data.sourceRef,
      kind,
      body,
      range: { book: reference.book, chapter: reference.chapter, verseStart: reference.verse, verseEnd: reference.verse },
      quotedText: data.data.central?.text ?? '',
    });
    feedback.success();
    showToast(kind === 'prayer' ? 'Oração salva no Diário' : 'Reflexão salva no Diário');
    data.reload();
    bump();
  };

  const complete = async () => {
    await repos.devotional.complete(date);
    feedback.success();
    setFinished(true);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    data.reload();
    bump();
  };

  if (!valid) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
        <EmptyState
          title="Devocional indisponível"
          description="Os devocionais ficam disponíveis no próprio dia. Volte ao início para ver o de hoje."
        />
        <View style={{ padding: layout.screenPadding }}>
          <Button label="Voltar ao início" onPress={() => router.replace('/')} />
        </View>
      </SafeAreaView>
    );
  }

  const index = stepIndex(step);
  const isLast = index === DEVOTIONAL_STEPS.length - 1;
  const completed = !!data.data?.session.completedAt;

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingHorizontal: spacing.sm, minHeight: layout.headerMinHeight }]}>
        <IconButton icon={X} transparent accessibilityLabel="Sair do devocional" onPress={leave} />
        <View style={[styles.headerCenter, { gap: spacing.xs }]}>
          <AppText variant="caption" color="textSecondary" accessibilityLiveRegion="polite">
            {finished ? 'Concluído' : `${STEP_LABELS[step]} · ${index + 1} de ${DEVOTIONAL_STEPS.length}`}
          </AppText>
          <View style={styles.progress}>
            <ProgressBar
              value={finished ? DEVOTIONAL_STEPS.length : index + 1}
              max={DEVOTIONAL_STEPS.length}
              accessibilityLabel="Progresso do devocional"
            />
          </View>
        </View>
        <View style={{ width: layout.touchTarget }} />
      </View>

      {data.status === 'error' ? (
        <ErrorState
          title="Não foi possível abrir o devocional"
          message="Seu progresso continua guardado. Tente novamente."
          onRetry={data.reload}
        />
      ) : !data.data || !devotional ? (
        <LoadingState />
      ) : (
        <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            ref={scrollRef}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              padding: layout.screenPadding,
              paddingBottom: step === 'reading' && verseActions.selection ? 380 : spacing.huge,
              maxWidth: layout.readingMaxWidth,
              width: '100%',
              alignSelf: 'center',
            }}
          >
            <Animated.View style={{ opacity: fade }}>
              {finished ? (
                <CompletionView
                  isToday={date === today}
                  onHome={() => router.replace('/')}
                  onReview={() => changeStep('word')}
                />
              ) : step === 'word' ? (
                <WordStep devotional={devotional} verseText={data.data.central?.text ?? null} />
              ) : step === 'reading' ? (
                <ReadingStep
                  devotional={devotional}
                  verses={data.data.verses}
                  annotations={data.data.annotations}
                  appearance={appearance}
                  notedVerses={verseActions.notedVerses}
                  isSelected={verseActions.isSelected}
                  onVersePress={verseActions.onVersePress}
                  onOpenChapter={() =>
                    router.push(readerHref(devotional.reading.book, devotional.reading.chapter, devotional.reference.verse))
                  }
                />
              ) : step === 'reflection' ? (
                <ReflectionStep
                  devotional={devotional}
                  saved={data.data.reflection?.body ?? null}
                  onSave={saveJournal('reflection')}
                />
              ) : (
                <PrayerStep devotional={devotional} saved={data.data.prayer?.body ?? null} onSave={saveJournal('prayer')} />
              )}
            </Animated.View>

            {!finished ? (
              <View style={[styles.nav, { gap: spacing.sm, marginTop: spacing.xxl }]}>
                {index > 0 ? (
                  <Button
                    label="Anterior"
                    accessibilityLabel={`Etapa anterior: ${STEP_LABELS[DEVOTIONAL_STEPS[index - 1]!]}`}
                    variant="soft"
                    style={styles.flex}
                    onPress={() => changeStep(DEVOTIONAL_STEPS[index - 1]!)}
                  />
                ) : null}
                {isLast ? (
                  <Button
                    label={completed ? 'Encerrar' : 'Concluir meu momento'}
                    style={styles.flex}
                    onPress={complete}
                  />
                ) : (
                  <Button
                    label="Continuar"
                    accessibilityLabel={`Continuar para ${STEP_LABELS[DEVOTIONAL_STEPS[index + 1]!]}`}
                    style={styles.flex}
                    onPress={() => changeStep(DEVOTIONAL_STEPS[index + 1]!)}
                  />
                )}
              </View>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      )}
      {step === 'reading' && !finished ? verseActions.sheets : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center' },
  headerCenter: { flex: 1, alignItems: 'center' },
  progress: { width: '70%' },
  nav: { flexDirection: 'row' },
  flex: { flex: 1 },
});
