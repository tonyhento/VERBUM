import { Text } from 'react-native';

import { AppText, type AppTextProps } from '@/components';
import { useTheme } from '@/theme';

import { highlightSegments } from '../search';

export interface HighlightedTextProps extends Omit<AppTextProps, 'children'> {
  text: string;
  terms: string[];
}

/** Texto com os termos encontrados em destaque (negrito + fundo suave), sem alterar o conteúdo. */
export function HighlightedText({ text, terms, ...props }: HighlightedTextProps) {
  const { colors, fonts } = useTheme();
  return (
    <AppText {...props}>
      {highlightSegments(text, terms).map((segment, i) =>
        segment.match ? (
          <Text key={i} style={{ fontFamily: fonts.serifBold, backgroundColor: colors.highlight, color: colors.textPrimary }}>
            {segment.text}
          </Text>
        ) : (
          segment.text
        ),
      )}
    </AppText>
  );
}
