import { View } from 'react-native';

import { useTheme } from '@/theme';

export interface ProgressBarProps {
  value: number;
  max: number;
  accessibilityLabel: string;
}

/** Barra de progresso verde de 9 pt (progress). */
export function ProgressBar({ value, max, accessibilityLabel }: ProgressBarProps) {
  const { colors, layout, radii } = useTheme();
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max, now: value }}
      style={{
        height: layout.progressHeight,
        borderRadius: radii.pill,
        backgroundColor: colors.segmentedTrack,
        overflow: 'hidden',
      }}
    >
      <View style={{ width: `${ratio * 100}%`, height: '100%', backgroundColor: colors.brand }} />
    </View>
  );
}
