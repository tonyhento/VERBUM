import { useCallback, useState, type ReactElement } from 'react';

import { useRepositories } from '@/hooks/useRepositories';
import { feedback } from '@/services/feedback';
import { copyText, shareText } from '@/services/share';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';
import type { HighlightColor } from '@/theme';
import type { BookCode, Verse } from '@/types/bible';
import type { ChapterAnnotations, NoteRecord, VerseRange } from '@/types/userData';

import { JournalSheet } from './components/JournalSheet';
import { NoteEditorSheet } from './components/NoteEditorSheet';
import { VerseActionsPanel } from './components/VerseActionsPanel';
import { passageText, shareableQuote } from './quote';
import { formatRange } from './reference';
import { overlaps, selectionVerses, toggleVerse, type VerseSelection } from './selection';

export interface UseVerseActionsInput {
  book: BookCode | undefined;
  chapter: number;
  /** Versículos exibidos (o texto citado e copiado vem daqui). */
  verses: Verse[];
  annotations: ChapterAnnotations | undefined;
  /** Recarrega os dados da tela depois de uma alteração. */
  reload: () => void;
  /** Chamado antes de cada toque num versículo (ex.: fechar outro painel). */
  onBeforeSelect?: () => void;
}

/**
 * Seleção e ações do versículo (D-030), compartilhadas pelo leitor e pela
 * etapa Leitura do devocional: os mesmos repositórios e os mesmos registros
 * de grifos, favoritos, anotações e Diário — sem sistema paralelo.
 */
export function useVerseActions({ book, chapter, verses, annotations, reload, onBeforeSelect }: UseVerseActionsInput) {
  const repos = useRepositories();
  const bump = useUserDataStore((s) => s.bump);
  const showToast = useToastStore((s) => s.show);
  const [selection, setSelection] = useState<VerseSelection | null>(null);
  const [noteEditor, setNoteEditor] = useState<{ note: NoteRecord | null } | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);

  // Trocar de capítulo limpa a seleção.
  const [selectionFor, setSelectionFor] = useState(`${book}.${chapter}`);
  if (selectionFor !== `${book}.${chapter}`) {
    setSelectionFor(`${book}.${chapter}`);
    setSelection(null);
  }

  const range: VerseRange | null =
    selection && book ? { book, chapter, verseStart: selection.start, verseEnd: selection.end } : null;
  const selectedVerses = verses.filter((v) => selection && v.verse >= selection.start && v.verse <= selection.end);

  /** Depois de uma ação: avisa, recarrega do SQLite e encerra a seleção (exceto ao grifar, para trocar a cor). */
  const afterChange = (message: string, keepSelection = false) => {
    showToast(message);
    if (!keepSelection) setSelection(null);
    reload();
    bump();
  };

  const onVersePress = useCallback(
    (verse: number) => {
      feedback.selection();
      onBeforeSelect?.();
      setSelection((current) => toggleVerse(current, verse));
    },
    [onBeforeSelect],
  );

  const selectionList = selection ? selectionVerses(selection) : [];
  const colorsInSelection = new Set(selectionList.map((v) => annotations?.highlights.get(v)));
  const activeColor = colorsInSelection.size === 1 ? ([...colorsInSelection][0] ?? undefined) : undefined;
  const anyHighlighted = selectionList.some((v) => annotations?.highlights.has(v));
  const allFavorite = selectionList.length > 0 && selectionList.every((v) => annotations?.favorites.has(v));
  const touchingNotes = selection ? (annotations?.notes ?? []).filter((n) => overlaps(selection, n)) : [];
  const exactNote = touchingNotes.find(
    (n) => selection && n.verseStart === selection.start && n.verseEnd === selection.end,
  );
  const notedVerses = new Set(
    (annotations?.notes ?? []).flatMap((n) =>
      Array.from({ length: n.verseEnd - n.verseStart + 1 }, (_, i) => n.verseStart + i),
    ),
  );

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
    toggleFavorite: async () => {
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
      await repos.journal.createFromBible({ range, quotedText: passageText(selectedVerses), reflection });
      setJournalOpen(false);
      feedback.success();
      afterChange('Adicionado ao Diário');
    },
  };

  const sheets: ReactElement = (
    <>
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
        onToggleFavorite={actions.toggleFavorite}
        onCopy={actions.copy}
        onShare={actions.share}
        onNote={() => setNoteEditor({ note: exactNote ?? null })}
        onEditNote={(note) => setNoteEditor({ note })}
        onJournal={() => setJournalOpen(true)}
        onClose={() => setSelection(null)}
      />
      <NoteEditorSheet
        visible={!!noteEditor}
        reference={noteEditor?.note ? formatRange(noteEditor.note) : range ? formatRange(range) : ''}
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
    </>
  );

  const isSelected = (verse: number) => !!selection && verse >= selection.start && verse <= selection.end;

  return { selection, clearSelection: () => setSelection(null), onVersePress, isSelected, notedVerses, sheets };
}
