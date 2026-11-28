import { Pressable, type PressableProps } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

export interface TextButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
}

/** Link verde sem fundo (.textbtn). */
export function TextButton({ label, ...props }: TextButtonProps) {
  const { layout, opacity } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={4}
      {...props}
      style={({ pressed }) => ({
        minHeight: layout.touchTarget,
        justifyContent: 'center',
        opacity: pressed ? opacity.pressed : 1,
      })}
    >
      <AppText variant="button" color="brand">
        {label}
      </AppText>
    </Pressable>
  );
}
