import { Stack, useRouter } from 'expo-router';
import { BookOpen, ChevronRight } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, EmptyState, ErrorState, SearchField, SectionHeader, TextButton } from '@/components';
import { HighlightedText } from '@/features/bible/components/HighlightedText';
import { bibleRoutes, readerHref } from '@/features/bible/navigation';
import { passageText } from '@/features/bible/quote';
import { formatChapter, formatRange, formatRef } from '@/features/bible/reference';
import { invalidReferenceBook, parseReference, searchBooks } from '@/features/bible/referenceQuery';
import { searchTerms } from '@/features/bible/search';
import { stripEditorialBrackets } from '@/features/bible/verseText';
import { useRepositories } from '@/hooks/useRepositories';
import { useTheme } from '@/theme';
import type { Verse } from '@/types/bible';

const PAGE = 30;
const DEBOUNCE_MS = 300;

type ReferenceResult =
  | { kind: 'verses'; label: string; text: string; book: string; chapter: number; verse: number }
  | { kind: 'chapter'; label: string; book: string; chapter: number; verseCount: number }
  | { kind: 'missing'; label: string; book: string; chapter: number; verseCount: number };

interface TextResults {
  query: string;
  status: 'loading' | 'ready' | 'error';
  items: Verse[];
  total: number;
  loadingMore: boolean;
}

/**
 * Busca bíblica offline (D-035): primeiro interpreta a entrada como
 * referência; se não for uma passagem completa, busca livros e texto (FTS5).
 */
export default function SearchScreen() {
  const router = useRouter();
  const { colors, layout, spacing, radii } = useTheme();
  const { bible } = useRepositories();
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [nonce, setNonce] = useState(0);

  // Debounce: só consulta depois de uma pausa na digitação.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(input.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [input]);

  const reference = useMemo(() => parseReference(query), [query]);
  const invalidBook = useMemo(() => (reference ? null : invalidReferenceBook(query)), [query, reference]);
  const isPassage = reference?.chapter !== undefined;
  const books = useMemo(() => (isPassage ? [] : searchBooks(query)), [query, isPassage]);
  const terms = useMemo(() => searchTerms(query), [query]);
  const textQuery = !query || isPassage || invalidBook ? '' : query;

  // Referência: confere no banco se o capítulo/versículo existem e traz o texto.
  const [refResult, setRefResult] = useState<{ query: string; value: ReferenceResult | null } | null>(null);
  useEffect(() => {
    if (!reference?.chapter) return;
    let active = true;
    const { book, chapter, verseStart, verseEnd } = reference;
    bible
      .getVerseCount(book.code, chapter)
      .then(async (verseCount): Promise<ReferenceResult> => {
        if (verseStart === undefined) {
          return { kind: 'chapter', label: formatChapter(book.code, chapter), book: book.code, chapter, verseCount };
        }
        const end = Math.min(verseEnd ?? verseStart, verseCount);
        if (verseStart > verseCount) {
          return {
            kind: 'missing',
            label: formatRange({ book: book.code, chapter, verseStart, verseEnd: verseEnd ?? verseStart }),
            book: book.code,
            chapter,
            verseCount,
          };
        }
        const verses = await bible.getVerseRange(book.code, chapter, verseStart, end);
        return {
          kind: 'verses',
          label: formatRange({ book: book.code, chapter, verseStart, verseEnd: end }),
          text: passageText(verses),
          book: book.code,
          chapter,
          verse: verseStart,
        };
      })
      .then((value) => active && setRefResult({ query, value }))
      .catch(() => active && setRefResult({ query, value: null }));
    return () => {
      active = false;
    };
  }, [bible, reference, query]);
  const passage = isPassage && refResult?.query === query ? refResult.value : null;

  // Texto: contagem total + primeira página; demais páginas sob demanda.
  const [text, setText] = useState<TextResults | null>(null);
  const requestId = useRef(0);
  const current = text?.query === textQuery ? text : null;
  useEffect(() => {
    if (!textQuery) return;
    const id = ++requestId.current;
    Promise.all([bible.countSearchResults(textQuery), bible.searchVerses(textQuery, PAGE, 0)])
      .then(([total, items]) => {
        if (id === requestId.current) setText({ query: textQuery, status: 'ready', items, total, loadingMore: false });
      })
      .catch(() => {
        if (id === requestId.current)
          setText({ query: textQuery, status: 'error', items: [], total: 0, loadingMore: false });
      });
  }, [bible, textQuery, nonce]);

  const loadMore = () => {
    if (!current || current.status !== 'ready' || current.loadingMore || current.items.length >= current.total) return;
    const id = requestId.current;
    setText({ ...current, loadingMore: true });
    bible
      .searchVerses(current.query, PAGE, current.items.length)
      .then((page) => {
        if (id !== requestId.current) return;
        setText((prev) => (prev ? { ...prev, items: [...prev.items, ...page], loadingMore: false } : prev));
      })
      .catch(() => {
        if (id === requestId.current) setText((prev) => (prev ? { ...prev, loadingMore: false } : prev));
      });
  };

  const textStatus: 'idle' | 'loading' | 'ready' | 'error' = !textQuery
    ? 'idle'
    : !current
      ? 'loading'
      : current.status;
  const typing = input.trim() !== query;
  const nothingFound =
    !typing &&
    !!query &&
    !isPassage &&
    !invalidBook &&
    books.length === 0 &&
    textStatus === 'ready' &&
    current?.total === 0;

  const header = (
    <View style={{ gap: spacing.xl, paddingBottom: spacing.md }}>
      {!query && !typing ? (
        <AppText color="textSecondary">
          Busque por livro (Jó), referência (Jo 3:16, Salmos 23) ou palavras (graça). Acentos são opcionais; use
          aspas para uma frase exata.
        </AppText>
      ) : null}

      {invalidBook ? (
        <View style={{ gap: spacing.sm }}>
          <AppText accessibilityRole="alert">
            Essa passagem não existe. {invalidBook.name} tem {invalidBook.chapters}{' '}
            {invalidBook.chapters === 1 ? 'capítulo' : 'capítulos'}.
          </AppText>
          <ResultRow
            title={invalidBook.name}
            subtitle="Ver capítulos"
            onPress={() => router.push(bibleRoutes.book(invalidBook.code))}
          />
        </View>
      ) : null}

      {isPassage ? (
        <View style={{ gap: spacing.sm }}>
          <SectionHeader title="Passagem" />
          {!passage ? (
            <ActivityIndicator color={colors.brand} accessibilityLabel="Carregando passagem" />
          ) : passage.kind === 'verses' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${passage.label}. ${passage.text}`}
              accessibilityHint="Abre o versículo no leitor"
              onPress={() => router.push(readerHref(passage.book, passage.chapter, passage.verse))}
              style={({ pressed }) => [
                { backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg, gap: spacing.xs },
                pressed && { opacity: 0.75 },
              ]}
            >
              <AppText variant="bodyStrong" color="brand">
                {passage.label}
              </AppText>
              <AppText variant="passage">{passage.text}</AppText>
            </Pressable>
          ) : passage.kind === 'chapter' ? (
            <ResultRow
              title={passage.label}
              subtitle={`${passage.verseCount} versículos · Abrir capítulo`}
              onPress={() => router.push(readerHref(passage.book, passage.chapter))}
            />
          ) : (
            <View style={{ gap: spacing.sm }}>
              <AppText accessibilityRole="alert">
                {passage.label} não existe nesta edição. {formatChapter(passage.book, passage.chapter)} tem{' '}
                {passage.verseCount} versículos.
              </AppText>
              <ResultRow
                title={formatChapter(passage.book, passage.chapter)}
                subtitle="Abrir capítulo"
                onPress={() => router.push(readerHref(passage.book, passage.chapter))}
              />
            </View>
          )}
        </View>
      ) : null}

      {books.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <SectionHeader title={books.length === 1 ? 'Livro' : 'Livros'} />
          {books.map((book) => (
            <ResultRow
              key={book.code}
              title={book.name}
              subtitle={`${book.chapters} ${book.chapters === 1 ? 'capítulo' : 'capítulos'}`}
              onPress={() => router.push(bibleRoutes.book(book.code))}
            />
          ))}
        </View>
      ) : null}

      {textStatus === 'ready' && current && current.total > 0 ? (
        <SectionHeader
          title={`${current.total.toLocaleString('pt-BR')} ${current.total === 1 ? 'versículo' : 'versículos'}`}
        />
      ) : null}
    </View>
  );

  const items = textStatus === 'ready' ? (current?.items ?? []) : [];

  return (
    <>
      <Stack.Screen options={{ title: 'Buscar' }} />
      <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
        <View
          style={{
            paddingHorizontal: layout.screenPadding,
            paddingTop: spacing.md,
            paddingBottom: spacing.sm,
            maxWidth: layout.readingMaxWidth,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <SearchField
            value={input}
            onChangeText={setInput}
            onClear={input ? () => setInput('') : undefined}
            placeholder="Livro, referência ou palavra"
            accessibilityLabel="Buscar na Bíblia"
            autoFocus
            onSubmitEditing={() => setQuery(input.trim())}
          />
        </View>
        <FlatList
          testID="search-results"
          data={items}
          initialNumToRender={PAGE}
          keyExtractor={(v) => String(v.id)}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListHeaderComponent={header}
          renderItem={({ item }) => {
            const clean = stripEditorialBrackets(item.text);
            const label = formatRef(item);
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${label}. ${clean}`}
                accessibilityHint="Abre o versículo no leitor"
                onPress={() => router.push(readerHref(item.book, item.chapter, item.verse))}
                style={({ pressed }) => [
                  styles.result,
                  { borderBottomColor: colors.separator, paddingVertical: spacing.md, gap: spacing.xs },
                  pressed && { opacity: 0.75 },
                ]}
              >
                <AppText variant="bodyStrong" color="brand">
                  {label}
                </AppText>
                <HighlightedText variant="passage" text={clean} terms={terms} />
              </Pressable>
            );
          }}
          onEndReached={loadMore}
          onEndReachedThreshold={0.6}
          ListEmptyComponent={
            nothingFound ? (
              <EmptyState
                mascot="busca"
                title="Nada encontrado"
                description={`Nenhum versículo com “${query}”. Confira a grafia ou tente outra palavra. Para passagens, use o formato Jo 3:16.`}
              />
            ) : textStatus === 'error' ? (
              <ErrorState
                title="Não foi possível buscar"
                message="A busca acontece no próprio aparelho. Tente novamente."
                onRetry={() => setNonce((n) => n + 1)}
              />
            ) : textStatus === 'loading' || (typing && input.trim()) ? (
              <ActivityIndicator color={colors.brand} accessibilityLabel="Buscando" style={{ marginTop: spacing.xl }} />
            ) : undefined
          }
          ListFooterComponent={
            current?.loadingMore ? (
              <ActivityIndicator color={colors.brand} accessibilityLabel="Carregando mais resultados" style={{ margin: spacing.lg }} />
            ) : items.length > 0 && current ? (
              <View style={{ alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg }}>
                <AppText variant="footnote" color="textSecondary">
                  {items.length < current.total
                    ? `Mostrando ${items.length.toLocaleString('pt-BR')} de ${current.total.toLocaleString('pt-BR')}`
                    : 'Fim dos resultados'}
                </AppText>
                {items.length < current.total ? <TextButton label="Mostrar mais resultados" onPress={loadMore} /> : null}
              </View>
            ) : undefined
          }
          contentContainerStyle={{
            paddingHorizontal: layout.screenPadding,
            paddingTop: spacing.md,
            paddingBottom: spacing.huge,
            maxWidth: layout.readingMaxWidth,
            width: '100%',
            alignSelf: 'center',
          }}
        />
      </SafeAreaView>
    </>
  );

}

/** Linha de resultado para livros e capítulos. */
function ResultRow({ title, subtitle, onPress }: { title: string; subtitle: string; onPress: () => void }) {
  const { colors, spacing, icons, radii } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg, gap: spacing.md },
        pressed && { opacity: 0.75 },
      ]}
    >
      <BookOpen size={icons.size} color={colors.brand} strokeWidth={icons.strokeWidth} />
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="footnote" color="textSecondary">
          {subtitle}
        </AppText>
      </View>
      <ChevronRight size={icons.sizeSmall} color={colors.chevron} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  result: { borderBottomWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
