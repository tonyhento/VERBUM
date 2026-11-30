import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

/**
 * Botão circular de ação principal (.journal-add do protótipo): 58 pt,
 * verde, acima da barra de abas (quando houver) e respeitando a área segura.
 */
export function FloatingActionButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  aboveTabBar = true,
}: {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  /** A tela tem a barra de abas embaixo (abas principais). */
  aboveTabBar?: boolean;
}) {
  const { colors, layout, elevation, opacity } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBar = aboveTabBar
    ? layout.tabBarItemHeight + layout.tabBarPadding * 2 + layout.tabBarBottomGap
    : 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.root,
        elevation.fab,
        {
          width: layout.fabSize,
          height: layout.fabSize,
          borderRadius: layout.fabSize / 2,
          right: Math.max(18, insets.right),
          bottom: insets.bottom + tabBar + 17,
          backgroundColor: colors.brand,
          shadowColor: colors.shadow,
          opacity: pressed ? opacity.pressed : 1,
        },
      ]}
    >
      <Icon size={28} color={colors.textOnBrand} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
