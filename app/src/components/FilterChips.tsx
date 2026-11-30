import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

export interface FilterChipOption<T extends string> {
  value: T;
  label: string;
}

/**
 * Filtros em pílulas roláveis (.filter do protótipo, em versão de pílulas).
 * O selecionado fica em verde com texto branco; o nome sempre aparece.
 */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  wrap = false,
}: {
  options: FilterChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  /** Quebra em linhas em vez de rolar (poucas opções, ex.: no editor). */
  wrap?: boolean;
}) {
  const { colors, radii, spacing, layout } = useTheme();
  const chips = options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => ({
              minHeight: layout.touchTarget - 6,
              justifyContent: 'center',
              paddingHorizontal: spacing.md + 2,
              borderRadius: radii.pill,
              backgroundColor: selected ? colors.brand : pressed ? colors.pressed : colors.surface,
              borderWidth: selected ? 0 : StyleSheet.hairlineWidth * 2,
              borderColor: colors.separator,
            })}
          >
            <AppText variant="footnote" style={{ fontWeight: '600', color: selected ? colors.textOnBrand : colors.textPrimary }}>
              {o.label}
            </AppText>
          </Pressable>
        );
  });
  if (wrap) {
    return (
      <View accessibilityLabel={accessibilityLabel} style={[styles.wrap, { gap: spacing.sm }]}>
        {chips}
      </View>
    );
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={accessibilityLabel}
      contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.lg }}
      style={styles.bleed}
    >
      {chips}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ bleed: { flexGrow: 0 }, wrap: { flexDirection: 'row', flexWrap: 'wrap' } });
