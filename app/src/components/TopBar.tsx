import { ArrowLeft } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';
import { IconButton } from './IconButton';

export interface TopBarProps {
  title: string;
  onBack: () => void;
  backLabel?: string;
}

/**
 * Barra com voltar e título, no mesmo padrão do cabeçalho nativo da pilha
 * (Diário, Favoritos, Grifos, Anotações). Usada onde a tela não tem esse
 * cabeçalho, como a aba Perfil.
 */
export function TopBar({ title, onBack, backLabel = 'Voltar' }: TopBarProps) {
  const { layout, spacing } = useTheme();
  return (
    <View
      style={[
        styles.row,
        { minHeight: layout.headerMinHeight, paddingHorizontal: spacing.xs, gap: spacing.md + 2 },
      ]}
    >
      <IconButton icon={ArrowLeft} transparent accessibilityLabel={backLabel} onPress={onBack} />
      <AppText variant="headerTitle" accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
});
