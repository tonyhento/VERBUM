import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components';
import { formatRef } from '@/features/bible/reference';
import type { DayStatus, DevotionalSession } from '@/repositories/devotionalRepository';
import { useTheme } from '@/theme';

import { STEP_LABELS, type Devotional } from '../content';
import { CoverImage } from './CoverImage';
import { StepIndicator } from './StepIndicator';

export interface DevotionalCardProps {
  devotional: Devotional;
  eyebrow: string;
  status: DayStatus;
  session: DevotionalSession | null;
  onStart: () => void;
}

/**
 * Cartão principal da Home (hero do protótipo no telefone): capa em cima,
 * texto e ação embaixo, sobre fundo branco — o texto nunca fica sobre a foto.
 */
export function DevotionalCard({ devotional, eyebrow, status, session, onStart }: DevotionalCardProps) {
  const { colors, radii, spacing } = useTheme();
  const next = session?.currentStep ?? 'word';

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.sheet }]}>
      <CoverImage devotional={devotional} />
      <View style={{ paddingHorizontal: spacing.xl - 4, paddingTop: spacing.lg + 2, paddingBottom: spacing.xl - 4 }}>
        <View
          accessible
          accessibilityLabel={status === 'completed' ? `${eyebrow}, concluído` : eyebrow}
          style={[styles.eyebrowRow, { gap: spacing.xs }]}
        >
          {status === 'completed' ? <Check size={15} color={colors.brand} strokeWidth={2.6} /> : null}
          <AppText variant="eyebrow" color={status === 'completed' ? 'brand' : 'textSecondary'}>
            {eyebrow}
          </AppText>
        </View>
        <AppText variant="editorialTitle" accessibilityRole="header" style={{ marginTop: spacing.xs + 2 }}>
          {devotional.title}
        </AppText>
        <AppText color="textSecondary" style={{ marginTop: spacing.xxs }}>
          {formatRef(devotional.reference)}
        </AppText>

        <View style={{ marginTop: spacing.lg }}>
          <StepIndicator
            current={status === 'in-progress' ? next : null}
            doneUntil={status === 'completed' ? 'all' : status === 'in-progress' ? session?.furthestStep : null}
          />
        </View>

        <View style={{ marginTop: spacing.lg }}>
          {status === 'completed' ? (
            <Button label="Rever devocional" variant="soft" fullWidth onPress={onStart} />
          ) : status === 'in-progress' ? (
            <Button
              label="Continuar meu momento"
              accessibilityHint={`Retoma na etapa ${STEP_LABELS[next]}`}
              fullWidth
              onPress={onStart}
            />
          ) : (
            <Button label="Começar meu momento" fullWidth onPress={onStart} />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center' },
});
