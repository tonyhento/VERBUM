import { Text, type TextProps } from 'react-native';

import { useTheme, type SemanticColors, type TextVariant } from '@/theme';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: keyof SemanticColors;
}

/** Limite de ampliação da fonte do sistema para títulos grandes não quebrarem o layout. */
const maxScale: Partial<Record<TextVariant, number>> = {
  display: 1.3,
  hero: 1.3,
  welcomeTitle: 1.3,
  brand: 1.2,
  brandMark: 1.0,
  tabLabel: 1.3,
};

/** Texto do design system. Todo texto da interface deve passar por aqui. */
export function AppText({
  variant = 'body',
  color = 'textPrimary',
  style,
  ...props
}: AppTextProps) {
  const theme = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={maxScale[variant]}
      {...props}
      style={[theme.text[variant], { color: theme.colors[color] }, style]}
    />
  );
}
