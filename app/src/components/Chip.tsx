import { View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

/** Etiqueta em pílula (.chip). */
export function Chip({ label }: { label: string }) {
  const { colors, radii, spacing } = useTheme();
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        borderRadius: radii.pill,
        paddingHorizontal: spacing.md - 1,
        paddingVertical: spacing.xs + 1,
        backgroundColor: colors.brandTint,
      }}
    >
      <AppText variant="caption" color="brand">
        {label}
      </AppText>
    </View>
  );
}
