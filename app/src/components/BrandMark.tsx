import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

/**
 * Símbolo V do VERBUM (.mark): letra V serifada em quadrado arredondado.
 * Provisório até existir o arquivo vetorial oficial do logotipo.
 */
export function BrandMark({ size }: { size?: number }) {
  const { colors, layout, radii, text } = useTheme();
  const side = size ?? layout.brandMarkSize;
  const scale = side / layout.brandMarkSize;
  return (
    <View
      style={[
        styles.mark,
        {
          width: side,
          height: side,
          borderRadius: radii.tile * scale,
          backgroundColor: colors.brandDeep,
        },
      ]}
    >
      <AppText
        variant="brandMark"
        style={{
          color: colors.textOnBrandDeep,
          fontSize: text.brandMark.fontSize * scale,
          lineHeight: text.brandMark.lineHeight * scale,
        }}
      >
        V
      </AppText>
    </View>
  );
}

/** Símbolo + palavra VERBUM, como no cabeçalho do protótipo (.brand). */
export function BrandLockup() {
  const { spacing } = useTheme();
  return (
    <View style={[styles.lockup, { gap: spacing.sm + 2 }]} accessible accessibilityLabel="VERBUM">
      <BrandMark />
      <AppText variant="brand">VERBUM</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { alignItems: 'center', justifyContent: 'center' },
  lockup: { flexDirection: 'row', alignItems: 'center' },
});
