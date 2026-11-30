import { usePreventRemove, useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Card, FilterChips, TextButton } from '@/components';
import { passageText } from '@/features/bible/quote';
import { formatRange } from '@/features/bible/reference';
import { parseReference } from '@/features/bible/referenceQuery';
import { useRepositories } from '@/hooks/useRepositories';
import type { BibleRepository } from '@/repositories/bibleRepository';
import { JOURNAL_LIMITS } from '@/repositories/journalRepository';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';
import { useTheme } from '@/theme';
import { TRANSLATION_ID, type JournalCategory, type JournalEntry, type JournalRef } from '@/types/userData';
import { formatActivityDate } from '@/utils/dates';

import { CATEGORY_LABEL, JOURNAL_CATEGORIES } from '../categories';
import { draftKey, journalRoutes } from '../navigation';

export const EDITIONS: Record<string, string> = { 'BLIVRE-2018': 'Bíblia Livre (BLIVRE), 2018' };

interface Values {
  category: JournalCategory;
  title: string;
  body: string;
  refs: JournalRef[];
}

const same = (a: Values, b: Values) =>
  a.category === b.category &&
  a.title.trim() === b.title.trim() &&
  a.body.trim() === b.body.trim() &&
  a.refs.map(refKey).join('|') === b.refs.map(refKey).join('|');

/** "hoje às 14:05", "ontem às 09:10" ou "em 28 de nov. de 2026". */
const when = (iso: string) => {
  const t = formatActivityDate(iso);
  return /^(hoje|ontem)/.test(t) ? t : `em ${t}`;
};

function refKey(r: { book: string; chapter: number; verseStart: number; verseEnd: number }) {
  return `${r.book}.${r.chapter}.${r.verseStart}-${r.verseEnd}`;
}

/** Passagem a partir de "JHN.3.16-18", com o texto atual do banco bíblico. */
async function lookupRef(bible: BibleRepository, value: string): Promise<JournalRef | null> {
  const m = /^([1-3]?[A-Z]{2,3})\.(\d+)\.(\d+)(?:-(\d+))?$/.exec(value);
  if (!m) return null;
  const [, book = '', ch, vs, ve] = m;
  const start = Number(vs);
  const verses = await bible.getVerseRange(book, Number(ch), start, Number(ve ?? vs));
  if (verses.length === 0) return null;
  return {
    book,
    chapter: Number(ch),
    verseStart: verses[0]!.verse,
    verseEnd: verses[verses.length - 1]!.verse,
    translationId: TRANSLATION_ID,
    quotedText: passageText(verses),
  };
}

const PLACEHOLDER: Record<JournalCategory, string> = {
  reflection: 'O que ficou com você hoje?',
  prayer: 'Escreva sua oração…',
  verse: 'O que este versículo diz a você?',
  gratitude: 'Pelo que você é grato hoje?',
  free: 'Escreva o que quiser…',
};

/**
 * Escrita no Diário (5.3): categoria, título opcional, texto e passagens.
 * Grava rascunho automaticamente (D-050), avisa antes de sair com
 * alterações e só cria o registro ao tocar em Salvar.
 */
export function JournalEditor({
  entry,
  initialCategory,
  initialRef,
}: {
  /** Registro em edição; sem ele, novo registro livre. */
  entry?: JournalEntry;
  initialCategory?: JournalCategory;
  /** Passagem inicial no formato "JHN.3.16-18". */
  initialRef?: string;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { colors, spacing, radii, text, fonts } = theme;
  const repos = useRepositories();
  const bump = useUserDataStore((s) => s.bump);
  const showToast = useToastStore((s) => s.show);
  const key = draftKey(entry?.id);
  const freeRefs = !entry || entry.source === 'free';

  const base: Values = entry
    ? { category: entry.category, title: entry.title ?? '', body: entry.body, refs: entry.refs }
    : { category: initialCategory ?? 'reflection', title: '', body: '', refs: [] };
  const [initial, setInitial] = useState<Values>(base);
  const [values, setValues] = useState<Values>(base);
  const [ready, setReady] = useState(false);
  const [restoredAt, setRestoredAt] = useState<string | null>(null);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [refInput, setRefInput] = useState('');
  const [refError, setRefError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const latest = useRef(values);
  useEffect(() => {
    latest.current = values;
  });

  const dirty = ready && !same(values, initial);
  const canSave = !saving && (values.body.trim().length > 0 || values.title.trim().length > 0 || (!freeRefs && dirty));

  // Recupera o rascunho e, num novo registro, a passagem indicada.
  useEffect(() => {
    let active = true;
    (async () => {
      const draft = await repos.journal.getDraft(key);
      let next = base;
      if (!entry && initialRef && !draft) {
        const found = await lookupRef(repos.bible, initialRef);
        if (found) next = { ...next, category: initialCategory ?? 'verse', refs: [found] };
        if (active) setInitial(next);
      }
      if (draft) {
        next = {
          category: draft.category,
          title: draft.title,
          body: draft.body,
          refs: freeRefs ? draft.refs : base.refs,
        };
        if (active) setRestoredAt(draft.savedAt);
      }
      if (!active) return;
      setValues(next);
      setReady(true);
    })().catch(() => active && setReady(true));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Rascunho automático, pouco depois de cada alteração.
  useEffect(() => {
    if (!dirty || saving) return;
    const t = setTimeout(() => {
      repos.journal
        .saveDraft(key, { ...latest.current })
        .then(setDraftSavedAt)
        .catch(() => undefined);
    }, 700);
    return () => clearTimeout(t);
  }, [values, dirty, saving, key, repos.journal]);

  // Sair com alterações pede confirmação (D-050).
  const [left, setLeft] = useState(false);
  const onLeave = useCallback(({ repeat }: { repeat: () => void }) => {
    const proceed = () => {
      setLeft(true);
      repeat();
    };
    Alert.alert('Sair sem salvar?', 'Você pode guardar o que escreveu como rascunho e continuar depois.', [
      { text: 'Continuar escrevendo', style: 'cancel' },
      {
        text: 'Guardar rascunho',
        onPress: () => {
          repos.journal
            .saveDraft(key, { ...latest.current })
            .catch(() => undefined)
            .finally(proceed);
        },
      },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          repos.journal
            .deleteDraft(key)
            .catch(() => undefined)
            .finally(proceed);
        },
      },
    ]);
  }, [key, repos.journal]);
  const disablePrevention = usePreventRemove(dirty && !saving && !left, onLeave);

  async function addRef() {
    setRefError(null);
    const parsed = parseReference(refInput);
    if (!parsed?.chapter || !parsed.verseStart) {
      setRefError('Digite livro, capítulo e versículo, como “João 3:16” ou “Salmos 23:1-3”.');
      return;
    }
    const verses = await repos.bible.getVerseRange(parsed.book.code, parsed.chapter, parsed.verseStart, parsed.verseEnd ?? parsed.verseStart);
    if (verses.length === 0) {
      setRefError(`${parsed.book.name} ${parsed.chapter} não tem o versículo ${parsed.verseStart}.`);
      return;
    }
    const ref: JournalRef = {
      book: parsed.book.code,
      chapter: parsed.chapter,
      verseStart: verses[0]!.verse,
      verseEnd: verses[verses.length - 1]!.verse,
      translationId: TRANSLATION_ID,
      quotedText: passageText(verses),
    };
    if (values.refs.some((r) => refKey(r) === refKey(ref))) {
      setRefError('Essa passagem já está no registro.');
      return;
    }
    setValues((v) => ({ ...v, refs: [...v.refs, ref] }));
    setRefInput('');
  }

  async function save() {
    if (!canSave) return;
    setSaving(true);
    try {
      let id = entry?.id ?? '';
      if (entry) {
        await repos.journal.update(entry.id, { ...values, refs: freeRefs ? values.refs : undefined });
      } else {
        id = await repos.journal.create(values);
      }
      await repos.journal.deleteDraft(key);
      setLeft(true);
      disablePrevention();
      bump();
      showToast(entry ? 'Alterações salvas' : 'Registro salvo no Diário');
      if (entry) router.back();
      else router.replace(journalRoutes.entry(id));
    } catch {
      setSaving(false);
      Alert.alert('Não foi possível salvar', 'O que você escreveu continua aqui e no rascunho. Tente novamente.');
    }
  }

  function discardDraft() {
    Alert.alert('Descartar rascunho?', 'O texto do rascunho será apagado deste aparelho.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          void repos.journal.deleteDraft(key).then(() => {
            setValues(initial);
            setRestoredAt(null);
            setDraftSavedAt(null);
          });
        },
      },
    ]);
  }

  const field = {
    backgroundColor: colors.surface,
    borderRadius: radii.input,
    paddingHorizontal: spacing.lg,
    color: colors.textPrimary,
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.xl, paddingBottom: insets.bottom + spacing.xxxl, gap: spacing.lg }}
      >
        {restoredAt ? (
          <Card tone="verse" style={{ padding: spacing.lg, gap: spacing.xs }}>
            <AppText variant="bodyStrong">Rascunho recuperado</AppText>
            <AppText variant="footnote" color="textSecondary">
              Guardado {when(restoredAt)}. Ainda não está salvo no Diário.
            </AppText>
            <TextButton label="Descartar rascunho" onPress={discardDraft} />
          </Card>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <AppText variant="footnote" color="textSecondary" style={{ fontWeight: '600' }}>
            Categoria
          </AppText>
          <FilterChips<JournalCategory>
            accessibilityLabel="Categoria do registro"
            wrap
            value={values.category}
            onChange={(category) => setValues((v) => ({ ...v, category }))}
            options={JOURNAL_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c].one }))}
          />
        </View>

        <TextInput
          value={values.title}
          onChangeText={(title) => setValues((v) => ({ ...v, title }))}
          placeholder="Título (opcional)"
          placeholderTextColor={colors.textSecondary}
          maxLength={JOURNAL_LIMITS.title}
          accessibilityLabel="Título (opcional)"
          returnKeyType="next"
          style={[field, { minHeight: 52, fontFamily: fonts.serifSemiBold, fontSize: text.editorialSubtitle.fontSize - 2 }]}
        />

        <TextInput
          value={values.body}
          onChangeText={(body) => setValues((v) => ({ ...v, body }))}
          placeholder={PLACEHOLDER[values.category]}
          placeholderTextColor={colors.textSecondary}
          multiline
          maxLength={JOURNAL_LIMITS.body}
          accessibilityLabel="Seu registro"
          textAlignVertical="top"
          style={[
            field,
            { minHeight: 220, paddingTop: spacing.md + 2, paddingBottom: spacing.md + 2, fontFamily: fonts.serifRegular, fontSize: text.passage.fontSize, lineHeight: text.passage.lineHeight },
          ]}
        />
        {values.body.length > JOURNAL_LIMITS.body - 500 ? (
          <AppText variant="footnote" color="textSecondary">
            {values.body.length} de {JOURNAL_LIMITS.body} caracteres
          </AppText>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <AppText variant="footnote" color="textSecondary" style={{ fontWeight: '600' }}>
            {freeRefs ? 'Passagens (opcional)' : 'Passagem de origem'}
          </AppText>
          {values.refs.map((ref) => (
            <Card key={refKey(ref)} tone="verse" style={{ padding: spacing.lg }}>
              <View style={[styles.row, { gap: spacing.md }]}>
                <View style={[styles.flex, { gap: spacing.xs }]}>
                  <AppText variant="bodyStrong" color="brand">
                    {formatRange(ref)}
                  </AppText>
                  <AppText variant="passage" numberOfLines={3}>
                    “{ref.quotedText}”
                  </AppText>
                </View>
                {freeRefs ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remover passagem ${formatRange(ref)}`}
                    hitSlop={10}
                    onPress={() => setValues((v) => ({ ...v, refs: v.refs.filter((r) => refKey(r) !== refKey(ref)) }))}
                  >
                    <X size={18} color={colors.textSecondary} strokeWidth={2} />
                  </Pressable>
                ) : null}
              </View>
            </Card>
          ))}
          {freeRefs ? (
            <View style={{ gap: spacing.xs }}>
              <View style={[styles.row, { gap: spacing.sm }]}>
                <TextInput
                  value={refInput}
                  onChangeText={(v) => {
                    setRefInput(v);
                    setRefError(null);
                  }}
                  onSubmitEditing={() => void addRef()}
                  placeholder="Ex.: João 3:16-18"
                  placeholderTextColor={colors.textSecondary}
                  autoCorrect={false}
                  accessibilityLabel="Adicionar passagem bíblica"
                  returnKeyType="done"
                  style={[field, styles.flex, { minHeight: 48, minWidth: 0 }]}
                />
                <View style={styles.noShrink}>
                  <Button label="Adicionar" variant="soft" disabled={!refInput.trim()} onPress={() => void addRef()} />
                </View>
              </View>
              {refError ? (
                <AppText variant="footnote" color="danger" accessibilityLiveRegion="polite">
                  {refError}
                </AppText>
              ) : null}
            </View>
          ) : null}
        </View>

        <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
          <Button label={entry ? 'Salvar alterações' : 'Salvar registro'} disabled={!canSave} onPress={() => void save()} fullWidth />
          <AppText variant="footnote" color="textSecondary" style={styles.center} accessibilityLiveRegion="polite">
            {saving ? 'Salvando…' : dirty && draftSavedAt ? `Rascunho guardado ${when(draftSavedAt)}` : 'Fica guardado só neste aparelho.'}
          </AppText>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { textAlign: 'center' },
  noShrink: { flexShrink: 0 },
});
