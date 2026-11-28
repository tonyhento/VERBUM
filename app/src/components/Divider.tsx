import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

export interface DividerProps {
  /** Recuo à esquerda, como nas listas com tile (.list-item + .list-item::before). */
  inset?: number;
  insetRight?: number;
}

/** Linha divisória fina na cor `separator`. Decorativa: ignorada por leitores de tela. */
export function Divider({ inset = 0, insetRight = 0 }: DividerProps) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.separator,
        marginLeft: inset,
        marginRight: insetRight,
      }}
    />
  );
}
