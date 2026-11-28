import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

/** Estado de carregamento discreto, com rótulo para leitores de tela. */
export function LoadingState({ label = 'Carregando…' }: { label?: string }) {
  const { colors, spacing } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={[styles.root, { paddingVertical: spacing.xxxl, gap: spacing.md }]}
    >
      <ActivityIndicator color={colors.brand} />
      <AppText variant="footnote" color="textSecondary">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center' },
});
