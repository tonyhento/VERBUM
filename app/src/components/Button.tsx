import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

export type ButtonVariant = 'primary' | 'soft' | 'danger';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Botão em pílula (.button do protótipo). */
export function Button({
  label,
  variant = 'primary',
  fullWidth,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const { colors, radii, layout, opacity, spacing } = useTheme();
  const palette = {
    primary: { background: colors.brand, text: 'textOnBrand' },
    soft: { background: colors.brandTint, text: 'brand' },
    danger: { background: colors.dangerTint, text: 'danger' },
  } as const;
  const { background, text } = palette[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      {...props}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: layout.touchTarget,
          paddingHorizontal: spacing.lg + 1,
          paddingVertical: spacing.sm + 1,
          borderRadius: radii.pill,
          backgroundColor: background,
          opacity: disabled ? opacity.disabled : pressed ? opacity.pressed : 1,
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {/* textBreakStrategy "simple": no Android, a estratégia padrão às vezes mede o
          texto em negrito mais estreito do que é e corta a última palavra. */}
      <AppText variant="button" color={text} style={styles.label} textBreakStrategy="simple">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  fullWidth: { alignSelf: 'stretch' },
  label: { textAlign: 'center', flexShrink: 1 },
});
