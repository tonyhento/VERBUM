import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components';
import { useTheme } from '@/theme';

import { DEVOTIONAL_STEPS, STEP_LABELS, stepIndex, type DevotionalStep } from '../content';

export interface StepIndicatorProps {
  /** Etapa atual (destacada). */
  current?: DevotionalStep | null;
  /** Etapas antes desta aparecem como concluídas; `all` marca as quatro. */
  doneUntil?: DevotionalStep | 'all' | null;
}

/**
 * As quatro etapas como uma régua discreta: quatro segmentos de mesma
 * largura (concluída = verde, atual = verde claro com contorno, a fazer =
 * linha) com o nome embaixo. Não quebra linha em telas estreitas.
 */
export function StepIndicator({ current, doneUntil }: StepIndicatorProps) {
  const { colors, spacing } = useTheme();
  const doneCount = doneUntil === 'all' ? DEVOTIONAL_STEPS.length : doneUntil ? stepIndex(doneUntil) : 0;
  const summary = DEVOTIONAL_STEPS.map((step, i) => {
    const state = i < doneCount ? 'concluída' : step === current ? 'atual' : 'a fazer';
    return `${STEP_LABELS[step]}, ${state}`;
  }).join('; ');

  return (
    <View accessible accessibilityRole="summary" accessibilityLabel={`Etapas: ${summary}`} style={[styles.row, { gap: spacing.xs + 2 }]}>
      {DEVOTIONAL_STEPS.map((step, i) => {
        const done = i < doneCount;
        const active = step === current && !done;
        return (
          <View key={step} style={styles.item}>
            <View
              style={[
                styles.bar,
                {
                  backgroundColor: done ? colors.brand : active ? colors.brandTintStrong : colors.separator,
                },
              ]}
            />
            <AppText
              variant="caption"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              maxFontSizeMultiplier={1.3}
              color={done || active ? 'brand' : 'textSecondary'}
              style={{ marginTop: spacing.xs + 1, fontSize: 12, fontWeight: active ? '800' : '600' }}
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
  row: { flexDirection: 'row' },
  item: { flex: 1, minWidth: 0 },
  bar: { height: 4, borderRadius: 2 },
});
