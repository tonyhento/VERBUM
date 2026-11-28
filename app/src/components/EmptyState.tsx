import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

export interface EmptyStateProps {
  title: string;
  description: string;
  hint?: string;
  /** Ilustração opcional (ex.: a ovelha). Use com parcimônia. */
  illustration?: ImageSourcePropType;
}

/** Estado vazio centralizado (.journal-empty). */
export function EmptyState({ title, description, hint, illustration }: EmptyStateProps) {
  const { colors, spacing } = useTheme();
  return (
    <View style={[styles.root, { paddingVertical: spacing.xxxl }]}>
      {illustration && (
        <View
          style={[
            styles.mascot,
            { backgroundColor: colors.mascotBackground, marginBottom: spacing.xl },
          ]}
        >
          <Image source={illustration} style={styles.image} accessibilityIgnoresInvertColors />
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

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center' },
  mascot: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '92%', height: '92%' },
  center: { textAlign: 'center' },
  copy: { maxWidth: 300 },
});
