import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { BottomSheet, ListGroup, ListItem, SegmentedControl } from '@/components';
import { useTheme } from '@/theme';
import type { Testament } from '@/types/bible';

import { BOOKS, getBook } from '../books';
import { ChapterGrid } from './ChapterGrid';

type Step = 'book' | 'chapter' | 'verse';

export interface PassagePickerSheetProps {
  visible: boolean;
  onClose: () => void;
  book: string;
  chapter: number;
  verseCount: number;
  onSelectChapter: (book: string, chapter: number) => void;
  onSelectVerse: (verse: number) => void;
}

/**
 * Seletor dentro do leitor: troca de livro, de capítulo ou vai direto a um
 * versículo do capítulo atual, sem sair da leitura.
 */
export function PassagePickerSheet({
  visible,
  onClose,
  book,
  chapter,
  verseCount,
  onSelectChapter,
  onSelectVerse,
}: PassagePickerSheetProps) {
  const { layout, spacing } = useTheme();
  const [step, setStep] = useState<Step>('chapter');
  const [pendingBook, setPendingBook] = useState(book);
  const [testament, setTestament] = useState<Testament>(getBook(book)?.testament ?? 'OT');
  const meta = getBook(pendingBook);

  const close = () => {
    setStep('chapter');
    setPendingBook(book);
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={close} title={meta?.name} testID="passage-picker">
      <View
        style={{ paddingHorizontal: layout.screenPadding, gap: spacing.md, paddingTop: spacing.sm }}
      >
        <SegmentedControl
          accessibilityLabel="Escolher"
          value={step}
          onChange={setStep}
          options={[
            { value: 'book', label: 'Livro' },
            { value: 'chapter', label: 'Capítulo' },
            ...(pendingBook === book ? [{ value: 'verse' as const, label: 'Versículo' }] : []),
          ]}
        />
      </View>
      <ScrollView
        contentContainerStyle={{ padding: layout.screenPadding, gap: spacing.md }}
        keyboardShouldPersistTaps="handled"
      >
        {step === 'book' ? (
          <>
            <SegmentedControl
              accessibilityLabel="Testamento"
              value={testament}
              onChange={setTestament}
              options={[
                { value: 'OT', label: 'Antigo' },
                { value: 'NT', label: 'Novo' },
              ]}
            />
            <ListGroup>
              {BOOKS.filter((b) => b.testament === testament).map((b) => (
                <ListItem
                  key={b.code}
                  title={b.name}
                  subtitle={b.code === pendingBook ? 'Livro atual' : undefined}
                  onPress={() => {
                    setPendingBook(b.code);
                    setStep('chapter');
                  }}
                />
              ))}
            </ListGroup>
          </>
        ) : step === 'chapter' && meta ? (
          <ChapterGrid
            count={meta.chapters}
            itemLabel="Capítulo"
            current={pendingBook === book ? chapter : undefined}
            onSelect={(c) => {
              close();
              onSelectChapter(pendingBook, c);
            }}
          />
        ) : (
          <ChapterGrid
            count={verseCount}
            itemLabel="Versículo"
            onSelect={(v) => {
              close();
              onSelectVerse(v);
            }}
          />
        )}
      </ScrollView>
    </BottomSheet>
  );
}
