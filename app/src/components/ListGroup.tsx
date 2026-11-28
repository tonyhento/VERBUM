import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';
import { Tile } from './Tile';

/** Grupo arredondado de itens com separadores recuados (.group). */
export function ListGroup({ children }: { children: ReactNode }) {
  const { colors, radii, layout, spacing } = useTheme();
  const items = Children.toArray(children);
  return (
    <View style={{ borderRadius: radii.card, backgroundColor: colors.surface, overflow: 'hidden' }}>
      {items.map((child, index) => (
        <Fragment key={index}>
          {index > 0 && (
            <View
              style={{
                height: StyleSheet.hairlineWidth,
                backgroundColor: colors.separator,
                marginLeft: spacing.lg - 1 + layout.tileSize + spacing.md,
                marginRight: spacing.lg - 1,
              }}
            />
          )}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

export interface ListItemProps extends Omit<PressableProps, 'children'> {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  tone?: 'brand' | 'warm';
}

/** Item de lista com tile, título, subtítulo e chevron (.list-item). */
export function ListItem({ title, subtitle, icon, tone, ...props }: ListItemProps) {
  const { colors, layout, spacing, icons } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      {...props}
      style={({ pressed }) => [
        styles.row,
        {
          minHeight: layout.listItemMinHeight,
          paddingHorizontal: spacing.lg - 1,
          paddingVertical: spacing.md - 1,
          gap: spacing.md,
          backgroundColor: pressed ? colors.pressed : 'transparent',
        },
      ]}
    >
      {icon && <Tile icon={icon} tone={tone} />}
      <View style={styles.copy}>
        <AppText variant="bodyStrong">{title}</AppText>
        {subtitle ? (
          <AppText variant="footnote" color="textSecondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <ChevronRight size={icons.sizeSmall} color={colors.chevron} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  copy: { flex: 1, gap: 3 },
});
