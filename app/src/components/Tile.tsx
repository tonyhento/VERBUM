import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { useTheme } from '@/theme';

/** Quadrado de 40 pt com ícone, à esquerda dos itens de lista (.tile / .tile-warm). */
export function Tile({
  icon: Icon,
  tone = 'brand',
}: {
  icon: LucideIcon;
  tone?: 'brand' | 'warm';
}) {
  const { colors, layout, radii, icons } = useTheme();
  return (
    <View
      style={{
        width: layout.tileSize,
        height: layout.tileSize,
        borderRadius: radii.tile,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tone === 'warm' ? colors.warmTint : colors.brandTint,
      }}
    >
      <Icon
        size={icons.size}
        strokeWidth={icons.strokeWidth}
        color={tone === 'warm' ? colors.warmIcon : colors.tileIcon}
      />
    </View>
  );
}
