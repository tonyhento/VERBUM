import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';
import { Divider } from './Divider';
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
            <Divider
              inset={spacing.lg - 1 + layout.tileSize + spacing.md}
              insetRight={spacing.lg - 1}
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
  /** Elemento de 40 pt no lugar do tile com ícone (ex.: a miniatura da Lumi). */
  leading?: ReactNode;
  /** Valor atual à direita, antes da seta (ex.: Tema · Claro). */
  value?: string;
  /** Elemento à direita no lugar da seta (ex.: um interruptor). */
  trailing?: ReactNode;
  /** Mostra a seta. Padrão: só quando o item abre algo (`onPress`). */
  chevron?: boolean;
}

/** Item de lista com tile, título, subtítulo e chevron (.list-item). */
export function ListItem({
  title,
  subtitle,
  icon,
  tone,
  leading,
  value,
  trailing,
  chevron,
  ...props
}: ListItemProps) {
  const { colors, layout, spacing, icons } = useTheme();
  const showChevron = chevron ?? (trailing === undefined && Boolean(props.onPress));
  const label = [title, value, subtitle].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole={props.onPress ? 'button' : undefined}
      accessibilityLabel={label}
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
      {leading ?? (icon && <Tile icon={icon} tone={tone} />)}
      <View style={styles.copy}>
        <AppText variant="bodyStrong">{title}</AppText>
        {subtitle ? (
          <AppText variant="footnote" color="textSecondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText color="textSecondary" numberOfLines={1} style={styles.value}>
          {value}
        </AppText>
      ) : null}
      {trailing}
      {showChevron ? (
        <ChevronRight size={icons.sizeSmall} color={colors.chevron} strokeWidth={2} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  copy: { flex: 1, gap: 3 },
  value: { maxWidth: '45%', textAlign: 'right' },
});
