import { useLocalSearchParams, useRouter } from 'expo-router';
import { ALargeSmall, ChevronDown, ChevronLeft, Search } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  Button,
  Chip,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  TextButton,
} from '@/components';
import { getBook } from '@/features/bible/books';
import { AppearanceSheet } from '@/features/bible/components/AppearanceSheet';
import { PassagePickerSheet } from '@/features/bible/components/PassagePickerSheet';
import { VerseItem } from '@/features/bible/components/VerseItem';
import { bibleRoutes, nextChapter, previousChapter, readerHref } from '@/features/bible/navigation';
import { formatChapter } from '@/features/bible/reference';
import { useReaderAppearance } from '@/features/bible/useReaderAppearance';
import { useVerseActions } from '@/features/bible/useVerseActions';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { feedback } from '@/services/feedback';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';
import { useTheme } from '@/theme';
import type { Verse } from '@/types/bible';

const POSITION_SAVE_DELAY = 600;
const FLASH_DURATION = 1600;
/** Espera depois do salto para o versículo, antes de mostrar a lista (ms). */
const REVEAL_DELAY = 60;
/** Mostra a lista mesmo que o salto não confirme (ms). */
const REVEAL_FALLBACK = 1200;

/** Leitor bíblico (2.2): texto integral do SQLite, navegação, aparência e posição. */
export default function ReaderScreen() {
  const params = useLocalSearchParams<{ book: string; chapter: string; verse?: string }>();
  const book = getBook(params.book ?? '');
  const chapter = Number(params.chapter);
  const requestedVerse = params.verse ? Number(params.verse) : undefined;
  const validChapter =
    !!book && Number.isInteger(chapter) && chapter >= 1 && chapter <= book.chapters;

  const router = useRouter();
  const { colors, layout, spacing, text } = useTheme();
  const repos = useRepositories();
  const bump = useUserDataStore((s) => s.bump);
  const showToast = useToastStore((s) => s.show);

  const appearance = useReaderAppearance();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [flashVerse, setFlashVerse] = useState<number | undefined>(undefined);
  const listRef = useRef<FlatList<Verse>>(null);
  const scrolledFor = useRef<string | null>(null);
  /**
   * Capítulo cuja lista já está na posição certa. Até lá a lista fica invisível,
   * para não piscar o começo do capítulo (ou o rodapé) antes de pular para um
   * versículo distante, como Salmos 119:105.
   */
  const [revealedFor, setRevealedFor] = useState<string | null>(null);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reveal = useCallback((key: string, delay: number) => {
    if (revealTimer.current) clearTimeout(revealTimer.current);
    revealTimer.current = setTimeout(() => setRevealedFor(key), delay);
  }, []);
  useEffect(
    () => () => {
      if (revealTimer.current) clearTimeout(revealTimer.current);
    },
    [],
  );

  const data = useAsyncData(async () => {
    if (!validChapter) return null;
    const [verses, annotations, completed, position] = await Promise.all([
      repos.bible.getChapter(book.code, chapter),
      repos.annotations.getChapter(book.code, chapter),
      repos.reading.completedChapters(book.code),
      repos.reading.getPosition(),
    ]);
    const restored =
      position && position.book === book.code && position.chapter === chapter
        ? position.verse
        : undefined;
    return { verses, annotations, completed: completed.has(chapter), restored };
  }, [repos, book?.code, chapter, validChapter]);

  // Registra a abertura (não conta como lido) e a posição inicial.
  useEffect(() => {
    if (!validChapter) return;
    repos.reading.recordVisit(book.code, chapter).catch(() => undefined);
  }, [repos, book?.code, chapter, validChapter]);

  const targetVerse = requestedVerse ?? data.data?.restored;
  const positionKey = `${book?.code ?? ''}.${chapter}.${requestedVerse ?? ''}`;
  const targetIndex = Math.max(0, (targetVerse ?? 1) - 1);

  // Restaura a posição de leitura (ou vai ao versículo pedido) uma única vez por capítulo.
  useEffect(() => {
    const verses = data.data?.verses;
    if (!verses || !validChapter) return;
    const key = positionKey;
    if (scrolledFor.current === key) return;
    scrolledFor.current = key;
    const verse = targetVerse ?? 1;
    repos.reading.savePosition(book.code, chapter, verse).catch(() => undefined);
    const index = Math.min(verses.length - 1, verse - 1);
    const timer = setTimeout(() => {
      // Antes do salto: se ele falhar, o onScrollToIndexFailed adia a revelação.
      reveal(key, index > 0 ? REVEAL_DELAY : 0);
      if (index > 0) listRef.current?.scrollToIndex({ index, animated: false, viewPosition: 0.1 });
      if (requestedVerse) setFlashVerse(requestedVerse);
    }, 50);
    const fallback = setTimeout(() => setRevealedFor(key), REVEAL_FALLBACK);
    return () => {
      clearTimeout(timer);
      clearTimeout(fallback);
    };
  }, [data.data, book?.code, chapter, requestedVerse, targetVerse, repos, validChapter, positionKey, reveal]);

  useEffect(() => {
    if (flashVerse === undefined) return;
    const timer = setTimeout(() => setFlashVerse(undefined), FLASH_DURATION);
    return () => clearTimeout(timer);
  }, [flashVerse]);

  // Guarda a posição aproximada (primeiro versículo visível) sem gravar a cada pixel.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const location = useRef({ book: book?.code ?? '', chapter });
  useEffect(() => {
    location.current = { book: book?.code ?? '', chapter };
  }, [book?.code, chapter]);
  const readingRef = useRef(repos.reading);
  useEffect(() => {
    readingRef.current = repos.reading;
  }, [repos.reading]);
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: { item: Verse; isViewable: boolean }[] }) => {
      const first = viewableItems.find((v) => v.isViewable)?.item;
      if (!first) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        const { book: b, chapter: c } = location.current;
        if (b) readingRef.current.savePosition(b, c, first.verse).catch(() => undefined);
      }, POSITION_SAVE_DELAY);
    },
    [],
  );
  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  const goTo = useCallback(
    (b: string, c: number, verse?: number) => router.replace(readerHref(b, c, verse)),
    [router],
  );
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(bibleRoutes.library));

  const toggleCompleted = async () => {
    if (!data.data || !book) return;
    if (data.data.completed) {
      await repos.reading.unmarkCompleted(book.code, chapter);
      showToast('Capítulo desmarcado');
    } else {
      await repos.reading.markCompleted(book.code, chapter);
      feedback.success();
      showToast('Capítulo marcado como lido');
    }
    bump();
  };

  const closeAppearance = useCallback(() => setAppearanceOpen(false), []);
  const verseActions = useVerseActions({
    book: book?.code,
    chapter,
    verses: data.data?.verses ?? [],
    annotations: data.data?.annotations,
    reload: data.reload,
    onBeforeSelect: closeAppearance,
  });
  const selection = verseActions.selection;

  if (!validChapter) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
        <EmptyState
          title="Passagem não encontrada"
          description="Volte e escolha um livro e um capítulo."
        />
        <View style={{ padding: layout.screenPadding }}>
          <Button label="Ir para a Bíblia" onPress={() => router.replace(bibleRoutes.library)} />
        </View>
      </SafeAreaView>
    );
  }

  const title = formatChapter(book.code, chapter);
  const prev = previousChapter({ book: book.code, chapter });
  const next = nextChapter({ book: book.code, chapter });
  const annotations = data.data?.annotations;
  const notedVerses = verseActions.notedVerses;

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.root, { backgroundColor: colors.surface }]}
    >
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: spacing.sm,
            minHeight: layout.headerMinHeight,
            borderBottomColor: colors.separator,
          },
        ]}
      >
        <IconButton icon={ChevronLeft} accessibilityLabel="Voltar" transparent onPress={goBack} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${title}. Escolher livro, capítulo ou versículo`}
          onPress={() => setPickerOpen(true)}
          style={[styles.titleButton, { minHeight: layout.touchTarget, gap: spacing.xs }]}
        >
          <AppText variant="bodyStrong" numberOfLines={1}>
            {title}
          </AppText>
          <ChevronDown size={16} color={colors.textSecondary} strokeWidth={2} />
        </Pressable>
        <IconButton
          icon={ALargeSmall}
          accessibilityLabel="Aparência da leitura"
          transparent
          onPress={() => {
            verseActions.clearSelection();
            setAppearanceOpen((v) => !v);
          }}
        />
        <IconButton
          icon={Search}
          accessibilityLabel="Buscar na Bíblia"
          transparent
          onPress={() => router.push(bibleRoutes.search)}
        />
      </View>

      {data.status === 'loading' && !data.data ? (
        <LoadingState label="Abrindo o capítulo…" />
      ) : data.status === 'error' && !data.data ? (
        <ErrorState
          title="Não foi possível abrir este capítulo"
          message="O texto continua guardado no aparelho. Tente novamente."
          detail={data.error.message}
          onRetry={data.reload}
        />
      ) : (
        <FlatList
          ref={listRef}
          data={data.data?.verses ?? []}
          keyExtractor={(v) => String(v.id)}
          // Desenha até o versículo de destino, para o salto acontecer de uma vez.
          initialNumToRender={Math.max(40, targetIndex + 12)}
          style={{ opacity: revealedFor === positionKey ? 1 : 0 }}
          windowSize={11}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          onScrollToIndexFailed={(info) => {
            listRef.current?.scrollToOffset({
              offset: info.averageItemLength * info.index,
              animated: false,
            });
            setTimeout(
              () =>
                listRef.current?.scrollToIndex({
                  index: info.index,
                  animated: false,
                  viewPosition: 0.1,
                }),
              80,
            );
            reveal(positionKey, 80 + REVEAL_DELAY);
          }}
          contentContainerStyle={{
            paddingHorizontal: layout.screenPadding - spacing.sm,
            paddingTop: spacing.xl,
            paddingBottom: appearanceOpen || selection ? 380 : spacing.huge,
            maxWidth: layout.readingMaxWidth,
            width: '100%',
            alignSelf: 'center',
          }}
          ListHeaderComponent={
            <AppText
              variant="scriptureHeading"
              accessibilityRole="header"
              style={{ paddingHorizontal: spacing.sm, marginBottom: spacing.lg }}
            >
              {title}
            </AppText>
          }
          renderItem={({ item }) => (
            <VerseItem
              verse={item.verse}
              text={item.text}
              appearance={appearance}
              highlight={annotations?.highlights.get(item.verse)}
              favorite={annotations?.favorites.has(item.verse)}
              hasNote={notedVerses.has(item.verse)}
              flash={flashVerse === item.verse}
              selected={verseActions.isSelected(item.verse)}
              onPress={verseActions.onVersePress}
            />
          )}
          ListFooterComponent={
            <View
              style={{ paddingHorizontal: spacing.sm, paddingTop: spacing.xxl, gap: spacing.lg }}
            >
              {data.data?.completed ? (
                <View style={[styles.doneRow, { gap: spacing.md }]}>
                  <Chip label="Capítulo lido" />
                  <TextButton
                    label="Desmarcar"
                    accessibilityLabel="Desmarcar capítulo lido"
                    onPress={toggleCompleted}
                  />
                </View>
              ) : (
                <Button label="Marcar capítulo como lido" onPress={toggleCompleted} fullWidth />
              )}
              <View style={[styles.pagination, { gap: spacing.sm }]}>
                {prev ? (
                  <Button
                    variant="soft"
                    label="Capítulo anterior"
                    accessibilityLabel={`Capítulo anterior: ${formatChapter(prev.book, prev.chapter)}`}
                    onPress={() => goTo(prev.book, prev.chapter)}
                    style={styles.flex}
                  />
                ) : null}
                {next ? (
                  <Button
                    variant="soft"
                    label="Próximo capítulo"
                    accessibilityLabel={`Próximo capítulo: ${formatChapter(next.book, next.chapter)}`}
                    onPress={() => goTo(next.book, next.chapter)}
                    style={styles.flex}
                  />
                ) : null}
              </View>
              <AppText
                variant="footnote"
                color="textSecondary"
                style={[styles.center, { fontSize: text.caption.fontSize }]}
              >
                Bíblia Livre (BLIVRE), 2018
              </AppText>
            </View>
          }
        />
      )}

      <PassagePickerSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        book={book.code}
        chapter={chapter}
        verseCount={data.data?.verses.length ?? 0}
        onSelectChapter={(b, c) => goTo(b, c)}
        onSelectVerse={(v) => {
          listRef.current?.scrollToIndex({ index: v - 1, animated: true, viewPosition: 0.1 });
          setFlashVerse(v);
        }}
      />
      <AppearanceSheet visible={appearanceOpen} onClose={() => setAppearanceOpen(false)} />
      {verseActions.sheets}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  doneRow: { flexDirection: 'row', alignItems: 'center' },
  pagination: { flexDirection: 'row' },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
});
