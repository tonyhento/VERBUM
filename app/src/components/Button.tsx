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
      {/* No Android, o texto em negrito às vezes é medido mais estreito do que é
          desenhado e a última palavra pula de linha ("Começar / jornada"). Com
          largura total, o rótulo ocupa toda a largura do botão em vez da medida. */}
      <AppText
        variant="button"
        color={text}
        style={[styles.label, fullWidth && styles.labelFull]}
        textBreakStrategy="simple"
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Coluna (não linha): no Android, texto com flexShrink dentro de uma linha às vezes
  // era medido na largura mínima e quebrava uma palavra por linha.
  base: { alignItems: 'center', justifyContent: 'center' },
  fullWidth: { alignSelf: 'stretch' },
  label: { textAlign: 'center', maxWidth: '100%' },
  labelFull: { alignSelf: 'stretch' },
});
