import { View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

export interface ScreenIntroProps {
  eyebrow?: string;
  title: string;
  description?: string;
}

/** Bloco de abertura das telas (.intro): eyebrow, título grande e descrição. */
export function ScreenIntro({ eyebrow, title, description }: ScreenIntroProps) {
  const { spacing } = useTheme();
  return (
    <View style={{ marginBottom: spacing.xl - 1 }}>
      {eyebrow ? (
        <AppText variant="eyebrow" color="textSecondary">
          {eyebrow.charAt(0).toLocaleUpperCase('pt-BR') + eyebrow.slice(1)}
        </AppText>
      ) : null}
      <AppText variant="display" accessibilityRole="header" style={{ marginTop: spacing.xs }}>
        {title}
      </AppText>
      {description ? (
        <AppText color="textSecondary" style={{ marginTop: spacing.sm }}>
          {description}
        </AppText>
      ) : null}
    </View>
  );
}
