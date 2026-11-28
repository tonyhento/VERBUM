import type { LucideIcon } from 'lucide-react-native';
import { Pressable, type PressableProps } from 'react-native';

import { useTheme } from '@/theme';

export interface IconButtonProps extends Omit<PressableProps, 'children'> {
  icon: LucideIcon;
  accessibilityLabel: string;
  active?: boolean;
  transparent?: boolean;
}

/** Botão circular de 44 pt com ícone (.iconbtn). */
export function IconButton({
  icon: Icon,
  active,
  transparent,
  disabled,
  ...props
}: IconButtonProps) {
  const { colors, layout, icons, opacity } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, selected: active }}
      disabled={disabled}
      {...props}
      style={({ pressed }) => ({
        width: layout.touchTarget,
        height: layout.touchTarget,
        borderRadius: layout.touchTarget / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: transparent ? 'transparent' : colors.surface,
        opacity: disabled ? opacity.disabled : pressed ? opacity.pressed : 1,
      })}
    >
      <Icon
        size={icons.size}
        color={colors.brand}
        strokeWidth={icons.strokeWidth}
        fill={active ? colors.brand : 'none'}
      />
    </Pressable>
  );
}
