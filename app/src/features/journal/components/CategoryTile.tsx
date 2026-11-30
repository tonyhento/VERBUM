import { View } from 'react-native';

import { useTheme } from '@/theme';
import type { JournalCategory } from '@/types/userData';

import { categoryIdentity } from '../categories';

/** Ícone da categoria num quadrado suave (.tile); decorativo para leitores de tela. */
export function CategoryTile({ category, size = 36 }: { category: JournalCategory; size?: number }) {
  const theme = useTheme();
  const { icon: Icon, tint, ink } = categoryIdentity(category, theme);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon size={size * 0.5} color={ink} strokeWidth={1.8} />
    </View>
  );
}
