import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { BrandLockup } from './BrandMark';

/**
 * Cabeçalho das abas principais: marca à esquerda. O acesso ao perfil, que era o avatar
 * à direita no protótipo, passou a ser a aba Perfil (D-058).
 */
export function Header() {
  const { layout, spacing } = useTheme();
  return (
    <View
      style={[
        styles.row,
        {
          minHeight: layout.headerMinHeight,
          paddingHorizontal: layout.screenPadding,
          paddingBottom: spacing.sm + 1,
        },
      ]}
    >
      <BrandLockup />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
