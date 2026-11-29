import { Image, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components';
import { formatRef } from '@/features/bible/reference';
import type { DayStatus, DevotionalSession } from '@/repositories/devotionalRepository';
import { useTheme } from '@/theme';

import { coverFor, STEP_LABELS, type Devotional } from '../content';
import { StepIndicator } from './StepIndicator';

export interface DevotionalCardProps {
  devotional: Devotional;
  eyebrow: string;
  status: DayStatus;
  session: DevotionalSession | null;
  onStart: () => void;
}

/** Cartão principal da Home (hero do protótipo): não iniciado, em andamento ou concluído. */
export function DevotionalCard({ devotional, eyebrow, status, session, onStart }: DevotionalCardProps) {
  const { colors, radii, spacing } = useTheme();
  const cover = coverFor(devotional);
  const reference = formatRef(devotional.reference);
  const next = session?.currentStep ?? 'word';

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderRadius: radii.sheet, borderColor: colors.separator },
      ]}
    >
      <View style={[styles.image, { backgroundColor: colors.imagePlaceholder }]}>
        {cover.source ? (
          <Image
            source={cover.source}
            accessible
            accessibilityRole="image"
            accessibilityLabel={cover.alt}
            resizeMode="cover"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
      </View>
      <View style={{ padding: spacing.xl - 4, gap: spacing.sm }}>
        <AppText variant="eyebrow" color="textSecondary">
          {eyebrow}
        </AppText>
        <AppText variant="hero" accessibilityRole="header">
          {devotional.title}
        </AppText>
        <AppText color="textSecondary">{reference}</AppText>

        <View style={{ marginVertical: spacing.sm }}>
          <StepIndicator
            compact
            current={status === 'in-progress' ? next : null}
            doneUntil={status === 'completed' ? 'all' : status === 'in-progress' ? session?.furthestStep : null}
          />
        </View>

        {status === 'completed' ? (
          <View style={{ gap: spacing.md }}>
            <AppText>Você reservou este momento com Deus. Ele continua aqui para quando quiser voltar.</AppText>
            <Button label="Rever devocional" variant="soft" fullWidth onPress={onStart} />
          </View>
        ) : status === 'in-progress' ? (
          <View style={{ gap: spacing.md }}>
            <AppText color="textSecondary">Próxima etapa: {STEP_LABELS[next]}</AppText>
            <Button label="Continuar meu momento" fullWidth onPress={onStart} />
          </View>
        ) : (
          <Button label="Começar meu momento" fullWidth onPress={onStart} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  image: { height: 190 },
});
