import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';
import { LUMI_ART, type LumiArt } from './lumiArt';
import { Mascot, type MascotPose } from './mascot';

export interface EmptyStateProps {
  title: string;
  description: string;
  hint?: string;
  /** Ilustração estática opcional. Use com parcimônia. */
  illustration?: ImageSourcePropType;
  /** Ovelha animada (D-060). Tem prioridade sobre `illustration`. */
  mascot?: MascotPose;
  /**
   * Ilustração da Lumi (D-065) para Diário, Favoritos, Anotações e Grifos. A esfera
   * já faz parte da arte: nada de círculo por trás. Tem prioridade sobre `mascot`.
   */
  art?: LumiArt;
}

/** Estado vazio centralizado (.journal-empty). */
export function EmptyState({ title, description, hint, illustration, mascot, art }: EmptyStateProps) {
  const { colors, spacing } = useTheme();
  return (
    <View style={[styles.root, { paddingVertical: spacing.xxxl }]}>
      {art ? (
        <Image
          source={LUMI_ART[art]}
          testID={`lumi-${art}`}
          accessible={false}
          accessibilityIgnoresInvertColors
          style={[styles.art, { marginBottom: spacing.xl }]}
        />
      ) : (mascot || illustration) && (
        <View
          style={[
            styles.mascot,
            { backgroundColor: colors.mascotBackground, marginBottom: spacing.xl },
          ]}
        >
          {mascot ? (
            <Mascot pose={mascot} size={MASCOT_SIZE} />
          ) : (
            <Image source={illustration} style={styles.image} accessibilityIgnoresInvertColors />
          )}
        </View>
      )}
      <AppText variant="section" style={styles.center} accessibilityRole="header">
        {title}
      </AppText>
      <AppText
        color="textSecondary"
        style={[styles.center, styles.copy, { marginTop: spacing.sm + 1 }]}
      >
        {description}
      </AppText>
      {hint ? (
        <AppText variant="button" style={[styles.center, { marginTop: spacing.sm + 1 }]}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

/** 92% do círculo de 160, a mesma margem da ilustração estática. */
const MASCOT_SIZE = 148;

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center' },
  mascot: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '92%', height: '92%' },
  /** Mesmo diâmetro do círculo da ovelha animada. */
  art: { width: 160, height: 160 },
  center: { textAlign: 'center' },
  copy: { maxWidth: 300 },
});
