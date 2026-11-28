import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';
import { TextButton } from './TextButton';

export interface SectionHeaderProps {
  title: string;
  /** Ação opcional à direita (ex.: "Ver tudo"). */
  actionLabel?: string;
  onActionPress?: () => void;
}

/** Título de seção (.section > h2): 21 pt, seguido do conteúdo da seção. */
export function SectionHeader({ title, actionLabel, onActionPress }: SectionHeaderProps) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { marginBottom: spacing.md - 1 }]}>
      <AppText variant="section" accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      {actionLabel && onActionPress ? (
        <TextButton label={actionLabel} onPress={onActionPress} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { flex: 1 },
});
