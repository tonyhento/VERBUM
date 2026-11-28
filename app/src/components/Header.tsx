import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { usePreferencesStore } from '@/state/preferencesStore';
import { useTheme } from '@/theme';

import { Avatar } from './Avatar';
import { BrandLockup } from './BrandMark';

/** Cabeçalho das abas principais (Header): marca à esquerda, perfil à direita (header do protótipo). */
export function Header() {
  const router = useRouter();
  const displayName = usePreferencesStore((state) => state.displayName);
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
      <Avatar name={displayName} onPress={() => router.push('/perfil')} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
