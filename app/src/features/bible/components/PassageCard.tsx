import { ChevronRight, PenLine } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, IconButton } from '@/components';
import { useTheme } from '@/theme';

export interface PassageCardProps {
  reference: string;
  text?: string;
  meta?: string;
  leading?: ReactNode;
  onPress: () => void;
  onEdit?: () => void;
  editLabel?: string;
}

/** Item das listas pessoais: referência, trecho e acesso direto à passagem. */
export function PassageCard({ reference, text, meta, leading, onPress, onEdit, editLabel }: PassageCardProps) {
  const { colors, radii, spacing, icons } = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderRadius: radii.card }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${reference}. ${text ?? ''}`}
        accessibilityHint="Abre a passagem no leitor"
        onPress={onPress}
        style={({ pressed }) => [
          styles.main,
          { padding: spacing.lg, gap: spacing.xs, opacity: pressed ? 0.75 : 1 },
        ]}
      >
        <View style={[styles.head, { gap: spacing.sm }]}>
          {leading}
          <AppText variant="bodyStrong" color="brand" style={styles.flex}>
            {reference}
          </AppText>
          {!onEdit ? <ChevronRight size={icons.sizeSmall} color={colors.chevron} strokeWidth={2} /> : null}
        </View>
        {text ? (
          <AppText variant="passage" numberOfLines={3}>
            {text}
          </AppText>
        ) : null}
        {meta ? (
          <AppText variant="footnote" color="textSecondary">
            {meta}
          </AppText>
        ) : null}
      </Pressable>
      {onEdit ? (
        <View style={{ paddingTop: spacing.sm, paddingRight: spacing.sm }}>
          <IconButton icon={PenLine} transparent accessibilityLabel={editLabel ?? 'Editar'} onPress={onEdit} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  main: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
