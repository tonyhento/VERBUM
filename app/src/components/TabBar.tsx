import type { BottomTabBarProps } from 'expo-router/tabs';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

export interface TabDefinition {
  label: string;
  icon: LucideIcon;
}

/**
 * Barra de abas flutuante em pílula, fiel ao `nav` do protótipo: largura
 * máxima de 470 pt, 12 pt acima da área segura, item ativo com fundo verde
 * claro e traço mais espesso.
 */
export function TabBar({
  state,
  emitter,
  navigateToTab,
  tabs,
}: BottomTabBarProps & { tabs: Record<string, TabDefinition> }) {
  const insets = useSafeAreaInsets();
  const { colors, layout, radii, icons, elevation, spacing } = useTheme();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        {
          bottom: layout.tabBarBottomGap + insets.bottom,
          paddingHorizontal: layout.tabBarSideInset,
        },
      ]}
    >
      <View
        accessibilityRole="tablist"
        style={[
          styles.bar,
          elevation.tabBar,
          {
            maxWidth: layout.tabBarMaxWidth,
            padding: layout.tabBarPadding,
            borderRadius: radii.tabBar,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.tabBarBorder,
            backgroundColor: colors.tabBarBackground,
            shadowColor: colors.shadow,
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const tab = tabs[route.name];
          if (!tab) return null;
          const focused = state.index === index;
          const Icon = tab.icon;
          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tab.label}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={[styles.item, { minHeight: layout.tabBarItemHeight }]}
            >
              {/* Fundo do item ativo só em volta do conteúdo, não da célula inteira. */}
              <View
                style={[
                  styles.pill,
                  {
                    borderRadius: (layout.tabBarItemHeight - 4) / 2,
                    backgroundColor: focused ? colors.brandTint : 'transparent',
                    gap: spacing.xxs,
                  },
                ]}
              >
                <Icon
                  testID={`tab-icon-${route.name}`}
                  size={icons.size}
                  color={focused ? colors.brand : colors.textSecondary}
                  strokeWidth={focused ? icons.strokeWidthActive : icons.strokeWidth}
                />
                <AppText
                  variant="tabLabel"
                  numberOfLines={1}
                  style={{
                    color: focused ? colors.brand : colors.textSecondary,
                    fontWeight: focused ? '700' : '500',
                  }}
                >
                  {tab.label}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: { width: '100%', flexDirection: 'row' },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    minWidth: 58,
  },
});
