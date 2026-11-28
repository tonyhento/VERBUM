import { useLocalSearchParams, useRouter } from 'expo-router';
import { ALargeSmall, ChevronDown, ChevronLeft, Search } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { JournalSheet } from '@/features/bible/components/JournalSheet';
import { NoteEditorSheet } from '@/features/bible/components/NoteEditorSheet';
import { PassagePickerSheet } from '@/features/bible/components/PassagePickerSheet';
import { VerseActionsPanel } from '@/features/bible/components/VerseActionsPanel';
import { VerseItem, type ReaderAppearance } from '@/features/bible/components/VerseItem';
import { bibleRoutes, nextChapter, previousChapter, readerHref } from '@/features/bible/navigation';
import { passageText, shareableQuote } from '@/features/bible/quote';
import { formatChapter, formatRange } from '@/features/bible/reference';
import {
  overlaps,
  selectionVerses,
  toggleVerse,
  type VerseSelection,
} from '@/features/bible/selection';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { feedback } from '@/services/feedback';
import { copyText, shareText } from '@/services/share';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';
import { READER_LINE_HEIGHTS, useTheme, type HighlightColor } from '@/theme';
import type { Verse } from '@/types/bible';
import type { NoteRecord, VerseRange } from '@/types/userData';

const POSITION_SAVE_DELAY = 600;
const FLASH_DURATION = 1600;

/** Leitor bíblico (2.2): texto integral do SQLite, navegação, aparência e posição. */
export default function ReaderScreen() {
  const params = useLocalSearchParams<{ book: string; chapter: string; verse?: string }>();
  const book = getBook(params.book ?? '');
  const chapter = Number(params.chapter);
  const requestedVerse = params.verse ? Number(params.verse) : undefined;
  const validChapter =
    !!book && Number.isInteger(chapter) && chapter >= 1 && chapter <= book.chapters;

  const router = useRouter();
  const { colors, layout, spacing, text, fonts } = useTheme();
  const repos = useRepositories();
  const bump = useUserDataStore((s) => s.bump);
  const showToast = useToastStore((s) => s.show);

  const fontSize = usePreferencesStore((s) => s.readerFontSize);
  const lineHeight = usePreferencesStore((s) => s.readerLineHeight);
  const fontFamily = usePreferencesStore((s) => s.readerFontFamily);
  const appearance = useMemo<ReaderAppearance>(
    () => ({
      fontSize,
      lineHeight: READER_LINE_HEIGHTS[lineHeight],
      fontFamily: fontFamily === 'serif' ? fonts.serifRegular : undefined,
    }),
    [fontSize, lineHeight, fontFamily, fonts.serifRegular],
  );

  const [pickerOpen, setPickerOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [flashVerse, setFlashVerse] = useState<number | undefined>(undefined);
  const [selection, setSelection] = useState<VerseSelection | null>(null);
  const [noteEditor, setNoteEditor] = useState<{ note: NoteRecord | null } | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const listRef = useRef<FlatList<Verse>>(null);
  const scrolledFor = useRef<string | null>(null);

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

  // Trocar de capítulo limpa a seleção.
  const [selectionFor, setSelectionFor] = useState(`${params.book}.${params.chapter}`);
  if (selectionFor !== `${params.book}.${params.chapter}`) {
    setSelectionFor(`${params.book}.${params.chapter}`);
    setSelection(null);
  }

  // Registra a abertura (não conta como lido) e a posição inicial.
  useEffect(() => {
    if (!validChapter) return;
    repos.reading.recordVisit(book.code, chapter).catch(() => undefined);
  }, [repos, book?.code, chapter, validChapter]);

  const targetVerse = requestedVerse ?? data.data?.restored;

  // Restaura a posição de leitura (ou vai ao versículo pedido) uma única vez por capítulo.
  useEffect(() => {
    const verses = data.data?.verses;
    if (!verses || !validChapter) return;
    const key = `${book.code}.${chapter}.${requestedVerse ?? ''}`;
    if (scrolledFor.current === key) return;
    scrolledFor.current = key;
    const verse = targetVerse ?? 1;
    repos.reading.savePosition(book.code, chapter, verse).catch(() => undefined);
    const index = Math.min(verses.length - 1, verse - 1);
    const timer = setTimeout(() => {
      if (index > 0) listRef.current?.scrollToIndex({ index, animated: false, viewPosition: 0.1 });
      if (requestedVerse) setFlashVerse(requestedVerse);
    }, 50);
    return () => clearTimeout(timer);
  }, [data.data, book?.code, chapter, requestedVerse, targetVerse, repos, validChapter]);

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

  const range: VerseRange | null =
    selection && book
      ? { book: book.code, chapter, verseStart: selection.start, verseEnd: selection.end }
      : null;
  const selectedVerses = (data.data?.verses ?? []).filter(
    (v) => selection && v.verse >= selection.start && v.verse <= selection.end,
  );

  /** Depois de uma ação concluída: avisa, recarrega do SQLite e encerra a seleção (exceto ao grifar, para permitir trocar a cor). */
  const afterChange = (message: string, keepSelection = false) => {
    showToast(message);
    if (!keepSelection) setSelection(null);
    data.reload();
    bump();
  };

  const onVersePress = useCallback((verse: number) => {
    feedback.selection();
    setAppearanceOpen(false);
    setSelection((current) => toggleVerse(current, verse));
  }, []);

  const actions = {
    highlight: async (color: HighlightColor) => {
      if (!range) return;
      await repos.annotations.setHighlight(range, color);
      feedback.light();
      afterChange('Grifo aplicado', true);
    },
    removeHighlight: async () => {
      if (!range) return;
      await repos.annotations.removeHighlight(range);
      afterChange('Grifo removido');
    },
    toggleFavorite: async (allFavorite: boolean) => {
      if (!range) return;
      if (allFavorite) {
        await repos.annotations.removeFavorite(range);
        afterChange('Removido dos favoritos');
      } else {
        await repos.annotations.addFavorite(range);
        feedback.light();
        afterChange('Adicionado aos favoritos');
      }
    },
    copy: async () => {
      if (!range) return;
      await copyText(shareableQuote(range, selectedVerses));
      feedback.light();
      showToast(selectedVerses.length > 1 ? 'Trecho copiado' : 'Versículo copiado');
      setSelection(null);
    },
    share: async () => {
      if (!range) return;
      await shareText(shareableQuote(range, selectedVerses)).catch(() => false);
      setSelection(null);
    },
    saveNote: async (body: string) => {
      if (!noteEditor) return;
      if (noteEditor.note) await repos.annotations.updateNote(noteEditor.note.id, body);
      else if (range) await repos.annotations.createNote(range, body);
      setNoteEditor(null);
      feedback.success();
      afterChange('Anotação salva');
    },
    deleteNote: async () => {
      if (!noteEditor?.note) return;
      await repos.annotations.deleteNote(noteEditor.note.id);
      setNoteEditor(null);
      afterChange('Anotação excluída');
    },
    saveJournal: async (reflection: string) => {
      if (!range) return;
      await repos.journal.createFromBible({
        range,
        quotedText: passageText(selectedVerses),
        reflection,
      });
      setJournalOpen(false);
      feedback.success();
      afterChange('Adicionado ao Diário');
    },
  };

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
  const selectionList = selection ? selectionVerses(selection) : [];
  const colorsInSelection = new Set(selectionList.map((v) => annotations?.highlights.get(v)));
  const activeColor =
    colorsInSelection.size === 1 ? ([...colorsInSelection][0] ?? undefined) : undefined;
  const anyHighlighted = selectionList.some((v) => annotations?.highlights.has(v));
  const allFavorite =
    selectionList.length > 0 && selectionList.every((v) => annotations?.favorites.has(v));
  const touchingNotes = selection
    ? (annotations?.notes ?? []).filter((n) => overlaps(selection, n))
    : [];
  const exactNote = touchingNotes.find(
    (n) => selection && n.verseStart === selection.start && n.verseEnd === selection.end,
  );
  const notedVerses = new Set(
    (annotations?.notes ?? []).flatMap((n) =>
      Array.from({ length: n.verseEnd - n.verseStart + 1 }, (_, i) => n.verseStart + i),
    ),
  );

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
            setSelection(null);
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
          initialNumToRender={40}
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
              selected={!!selection && item.verse >= selection.start && item.verse <= selection.end}
              onPress={onVersePress}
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
      <VerseActionsPanel
        visible={!!selection && !noteEditor && !journalOpen}
        reference={range ? formatRange(range) : ''}
        activeColor={activeColor}
        anyHighlighted={anyHighlighted}
        allFavorite={allFavorite}
        notes={touchingNotes}
        hasExactNote={!!exactNote}
        onHighlight={actions.highlight}
        onRemoveHighlight={actions.removeHighlight}
        onToggleFavorite={() => actions.toggleFavorite(allFavorite)}
        onCopy={actions.copy}
        onShare={actions.share}
        onNote={() => setNoteEditor({ note: exactNote ?? null })}
        onEditNote={(note) => setNoteEditor({ note })}
        onJournal={() => setJournalOpen(true)}
        onClose={() => setSelection(null)}
      />
      <NoteEditorSheet
        visible={!!noteEditor}
        reference={
          noteEditor?.note ? formatRange(noteEditor.note) : range ? formatRange(range) : ''
        }
        initialBody={noteEditor?.note?.body ?? ''}
        editing={!!noteEditor?.note}
        onSave={actions.saveNote}
        onDelete={actions.deleteNote}
        onClose={() => setNoteEditor(null)}
      />
      <JournalSheet
        visible={journalOpen}
        reference={range ? formatRange(range) : ''}
        quotedText={passageText(selectedVerses)}
        onSave={actions.saveJournal}
        onClose={() => setJournalOpen(false)}
      />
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
