import { View, type ViewProps } from 'react-native';

import { useTheme } from '@/theme';

export interface CardProps extends ViewProps {
  /** `verse` usa o fundo verde claro dos cartões de versículo (.card.verse). */
  tone?: 'default' | 'verse';
}

/** Cartão de raio 20 e padding 20. Separado do fundo por cor, sem sombra. */
export function Card({ tone = 'default', style, ...props }: CardProps) {
  const { colors, radii, spacing } = useTheme();
  return (
    <View
      {...props}
      style={[
        {
          borderRadius: radii.card,
          padding: spacing.xl,
          backgroundColor: tone === 'verse' ? colors.brandTint : colors.surface,
        },
        style,
      ]}
    />
  );
}
