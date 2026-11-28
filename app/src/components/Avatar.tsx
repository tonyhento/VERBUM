import { Pressable } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

export interface AvatarProps {
  name?: string;
  onPress?: () => void;
  size?: number;
}

/** Inicial do nome em círculo (.avatar). Sem nome, mostra "V". */
export function Avatar({ name, onPress, size }: AvatarProps) {
  const { colors, layout, opacity } = useTheme();
  const side = size ?? layout.avatarSize;
  const initial = Array.from(name?.trim() ?? '')[0]?.toLocaleUpperCase('pt-BR') ?? 'V';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Abrir perfil"
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        width: side,
        height: side,
        borderRadius: side / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
        opacity: pressed ? opacity.pressed : 1,
      })}
    >
      <AppText variant="bodyStrong" color="brand">
        {initial}
      </AppText>
    </Pressable>
  );
}
