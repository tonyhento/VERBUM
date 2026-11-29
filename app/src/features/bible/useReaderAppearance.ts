import { useMemo } from 'react';

import { usePreferencesStore } from '@/state/preferencesStore';
import { READER_LINE_HEIGHTS, useTheme } from '@/theme';

import type { ReaderAppearance } from './components/VerseItem';

/** Aparência da leitura escolhida pela identidade (D-036), usada no leitor e no devocional. */
export function useReaderAppearance(): ReaderAppearance {
  const { fonts } = useTheme();
  const fontSize = usePreferencesStore((s) => s.readerFontSize);
  const lineHeight = usePreferencesStore((s) => s.readerLineHeight);
  const fontFamily = usePreferencesStore((s) => s.readerFontFamily);
  return useMemo(
    () => ({
      fontSize,
      lineHeight: READER_LINE_HEIGHTS[lineHeight],
      fontFamily: fontFamily === 'serif' ? fonts.serifRegular : undefined,
    }),
    [fontSize, lineHeight, fontFamily, fonts.serifRegular],
  );
}
