import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components';
import { useTheme } from '@/theme';

import { DEVOTIONAL_STEPS, STEP_LABELS, stepIndex, type DevotionalStep } from '../content';

export interface StepIndicatorProps {
  /** Etapa atual (destacada). Sem valor: nenhuma etapa em andamento. */
  current?: DevotionalStep | null;
  /** Etapas até esta (exclusive) aparecem como concluídas; `all` marca as quatro. */
  doneUntil?: DevotionalStep | 'all' | null;
  compact?: boolean;
}

/** As quatro etapas do momento (Palavra, Leitura, Reflexão, Oração) com seu estado real. */
export function StepIndicator({ current, doneUntil, compact }: StepIndicatorProps) {
  const { colors, spacing } = useTheme();
  const doneCount =
    doneUntil === 'all' ? DEVOTIONAL_STEPS.length : doneUntil ? stepIndex(doneUntil) : 0;
  const summary = DEVOTIONAL_STEPS.map((step, i) => {
    const state = i < doneCount ? 'concluída' : step === current ? 'atual' : 'a fazer';
    return `${STEP_LABELS[step]}, ${state}`;
  }).join('; ');

  return (
    <View
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`Etapas: ${summary}`}
      style={[styles.row, { gap: compact ? spacing.sm : spacing.md }]}
    >
      {DEVOTIONAL_STEPS.map((step, i) => {
        const done = i < doneCount;
        const active = step === current && !done;
        return (
          <View key={step} style={[styles.item, { gap: spacing.xs }]}>
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: done ? colors.brand : active ? colors.brandTint : colors.surfaceMuted,
                  borderColor: done || active ? colors.brand : colors.separator,
                },
              ]}
            >
              {done ? <Check size={12} color={colors.textOnBrand} strokeWidth={3} /> : null}
            </View>
            <AppText
              variant="caption"
              color={done || active ? 'brand' : 'textSecondary'}
              style={{ fontWeight: active ? '800' : '600' }}
              numberOfLines={1}
            >
              {STEP_LABELS[step]}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  item: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
