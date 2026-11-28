import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components';
import { useTheme } from '@/theme';

export interface ChapterGridProps {
  count: number;
  onSelect: (number: number) => void;
  /** Rótulo acessível por item, ex.: "Capítulo". */
  itemLabel: string;
  current?: number;
  completed?: Set<number>;
  visited?: Set<number>;
}

/**
 * Grade numérica (.chapter-grid do protótipo). Distingue o atual (verde),
 * os concluídos (check) e os apenas abertos (fundo claro).
 */
export function ChapterGrid({
  count,
  onSelect,
  itemLabel,
  current,
  completed,
  visited,
}: ChapterGridProps) {
  const { colors, radii, layout, spacing } = useTheme();
  return (
    <View style={[styles.grid, { gap: spacing.sm }]}>
      {Array.from({ length: count }, (_, i) => {
        const n = i + 1;
        const isCurrent = n === current;
        const isDone = completed?.has(n) ?? false;
        const isVisited = visited?.has(n) ?? false;
        const state = [
          isCurrent && 'leitura atual',
          isDone && 'lido',
          !isDone && isVisited && 'aberto',
        ]
          .filter(Boolean)
          .join(', ');
        return (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`${itemLabel} ${n}${state ? `, ${state}` : ''}`}
            onPress={() => onSelect(n)}
            style={({ pressed }) => [
              styles.cell,
              {
                minWidth: layout.touchTarget,
                height: layout.touchTarget,
                borderRadius: radii.control,
                backgroundColor: isCurrent
                  ? colors.brand
                  : isVisited || isDone
                    ? colors.brandTint
                    : colors.surface,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <AppText variant="bodyStrong" color={isCurrent ? 'textOnBrand' : 'brand'}>
              {n}
            </AppText>
            {isDone ? (
              <View style={styles.badge} accessibilityElementsHidden importantForAccessibility="no">
                <Check
                  size={11}
                  strokeWidth={3}
                  color={isCurrent ? colors.textOnBrand : colors.brand}
                />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    flexBasis: 52,
    flexGrow: 1,
    maxWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: { position: 'absolute', top: 4, right: 5 },
});
