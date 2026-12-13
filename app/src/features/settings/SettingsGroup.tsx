import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AppText, ListGroup } from '@/components';
import { useTheme } from '@/theme';

/** Grupo das Configurações: rótulo discreto acima de uma lista arredondada. */
export function SettingsGroup({
  title,
  children,
  footer,
}: {
  title?: string;
  children: ReactNode;
  /** Nota curta abaixo do grupo. */
  footer?: string;
}) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      {title ? (
        <AppText
          variant="eyebrow"
          color="textSecondary"
          accessibilityRole="header"
          style={{ paddingHorizontal: spacing.xs }}
        >
          {title}
        </AppText>
      ) : null}
      <ListGroup>{children}</ListGroup>
      {footer ? (
        <AppText variant="footnote" color="textSecondary" style={{ paddingHorizontal: spacing.xs }}>
          {footer}
        </AppText>
      ) : null}
    </View>
  );
}
