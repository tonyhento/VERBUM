import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components';
import { useTheme } from '@/theme';

type Variant = 'outline' | 'guest';

/**
 * Botão em pílula da tela de boas-vindas do protótipo (.welcome-button):
 * `outline` = .welcome-google (branco com borda), `guest` = .welcome-guest (verde claro).
 */
export function WelcomeButton({
  label,
  onPress,
  variant,
  leading,
  disabled,
  note,
  accessibilityHint,
}: {
  label: string;
  onPress?: () => void;
  variant: Variant;
  leading?: ReactNode;
  disabled?: boolean;
  /** Texto curto à direita, ex.: "Em breve". */
  note?: string;
  accessibilityHint?: string;
}) {
  const { colors, radii, spacing, opacity } = useTheme();
  const background = variant === 'outline' ? colors.surface : colors.onboardingSecondaryButton;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={note ? `${label}, ${note.toLowerCase()}` : label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: background,
          borderRadius: radii.pill,
          borderWidth: variant === 'outline' ? StyleSheet.hairlineWidth * 2 : 0,
          borderColor: colors.onboardingOutline,
          gap: spacing.md,
          paddingHorizontal: spacing.lg,
          opacity: disabled ? opacity.disabled : pressed ? opacity.pressed : 1,
        },
      ]}
    >
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <AppText variant="button" color="onboardingText">
        {label}
      </AppText>
      {note ? (
        <AppText variant="footnote" color="onboardingTextSecondary">
          {note}
        </AppText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  leading: { alignItems: 'center', justifyContent: 'center' },
});
