import { Bookmark, StickyNote } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { highlightLabels, useTheme, type HighlightColor } from '@/theme';

import { stripEditorialBrackets } from '../verseText';

export interface ReaderAppearance {
  fontSize: number;
  lineHeight: number;
  fontFamily: string | undefined;
}

export interface VerseItemProps {
  verse: number;
  text: string;
  appearance: ReaderAppearance;
  highlight?: HighlightColor;
  favorite?: boolean;
  hasNote?: boolean;
  selected?: boolean;
  flash?: boolean;
  onPress?: (verse: number) => void;
}

/**
 * Um versículo no leitor: número discreto + texto integral (sem colchetes
 * editoriais). Grifo como fundo suave; favorito e anotação como ícones
 * pequenos junto ao número. Nenhum texto é truncado.
 */
export const VerseItem = memo(function VerseItem({
  verse,
  text,
  appearance,
  highlight,
  favorite,
  hasNote,
  selected,
  flash,
  onPress,
}: VerseItemProps) {
  const { colors, highlights, radii, spacing, text: type } = useTheme();
  const clean = stripEditorialBrackets(text);
  const background = highlight
    ? highlights[highlight]
    : selected || flash
      ? colors.selection
      : 'transparent';
  const state = [
    highlight && `grifado em ${highlightLabels[highlight].toLowerCase()}`,
    favorite && 'favorito',
    hasNote && 'com anotação',
    selected && 'selecionado',
  ]
    .filter(Boolean)
    .join(', ');
  const iconSize = Math.round(appearance.fontSize * 0.55);
  // No Android, o lineHeight de um Text aninhado vale para o parágrafo inteiro.
  // Por isso o número do versículo usa exatamente a mesma entrelinha do texto.
  const lineHeight = Math.round(appearance.fontSize * appearance.lineHeight);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Versículo ${verse}. ${clean}${state ? `${/[.!?;:]$/.test(clean) ? '' : '.'} ${state}` : ''}`}
      accessibilityHint="Toque para selecionar e ver as ações"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress ? () => onPress(verse) : undefined}
      style={[
        styles.item,
        {
          backgroundColor: background,
          borderRadius: radii.verse,
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xs - 1,
          borderColor: selected ? colors.brand : 'transparent',
        },
      ]}
    >
      <Text
        maxFontSizeMultiplier={1.6}
        style={{
          color: colors.textPrimary,
          fontSize: appearance.fontSize,
          lineHeight,
          fontFamily: appearance.fontFamily,
          textDecorationLine: selected ? 'underline' : 'none',
          textDecorationColor: colors.brand,
        }}
      >
        <Text
          style={[
            type.verseNumber,
            { color: colors.textSecondary, fontSize: Math.max(11, appearance.fontSize * 0.55), lineHeight },
          ]}
        >
          {verse}
          {favorite || hasNote ? ' ' : ''}
        </Text>
        {favorite ? (
          <View
            style={styles.icon}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Bookmark size={iconSize} color={colors.brand} fill={colors.brand} strokeWidth={2} />
          </View>
        ) : null}
        {hasNote ? (
          <View
            style={styles.icon}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <StickyNote size={iconSize} color={colors.warmIcon} strokeWidth={2} />
          </View>
        ) : null}
        {'  '}
        {clean}
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  item: { borderWidth: 1.5 },
  icon: { paddingHorizontal: 1 },
});
