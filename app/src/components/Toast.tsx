import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToastStore } from '@/state/toastStore';
import { useTheme } from '@/theme';

import { AppText } from './AppText';

/** Mensagem breve acima da barra de abas (.toast). Some após 2,5 s. */
export function Toast() {
  const message = useToastStore((state) => state.message);
  const hide = useToastStore((state) => state.hide);
  const insets = useSafeAreaInsets();
  const { colors, motion, radii, spacing } = useTheme();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(hide, motion.toastDuration);
    return () => clearTimeout(timer);
  }, [message, hide, motion.toastDuration]);

  if (!message) return null;
  return (
    <View pointerEvents="none" style={[styles.wrap, { bottom: 82 + insets.bottom }]}>
      <View
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={{
          backgroundColor: colors.toastBackground,
          borderRadius: radii.pill,
          paddingHorizontal: spacing.lg - 1,
          paddingVertical: spacing.sm + 2,
          maxWidth: '90%',
        }}
      >
        <AppText variant="footnote" style={{ color: colors.toastText }}>
          {message}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
