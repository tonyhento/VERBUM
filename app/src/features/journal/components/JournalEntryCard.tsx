import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components';
import { formatRange } from '@/features/bible/reference';
import { useTheme } from '@/theme';
import type { JournalEntry } from '@/types/userData';

import { CATEGORY_LABEL } from '../categories';
import { journalOriginLink } from '../origin';
import { entryDayLabel } from '../search';
import { CategoryTile } from './CategoryTile';

/** Prévia do registro: o texto pessoal ou, sem ele, a citação. */
export function entryPreview(entry: JournalEntry): string {
  if (entry.body) return entry.body;
  const ref = entry.refs[0];
  return ref ? `“${ref.quotedText}”` : '';
}

/**
 * Registro na lista do Diário (.journal-note): categoria com ícone e nome,
 * data, título opcional e duas linhas do texto. Sem sombra.
 */
export function JournalEntryCard({ entry, today, onPress }: { entry: JournalEntry; today: string; onPress: () => void }) {
  const { colors, radii, spacing } = useTheme();
  const label = CATEGORY_LABEL[entry.category].one;
  const day = entryDayLabel(entry.entryDate, today);
  const ref = entry.refs[0];
  const origin = journalOriginLink(entry)?.label ?? (ref ? formatRange(ref) : null);
  const preview = entryPreview(entry);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[`${label}, ${day}`, entry.title, origin, preview.slice(0, 120)].filter(Boolean).join('. ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? colors.pressed : colors.surface, borderRadius: radii.card, padding: spacing.lg, gap: spacing.md },
      ]}
    >
      <CategoryTile category={entry.category} />
      <View style={[styles.flex, { gap: 3 }]}>
        <AppText variant="footnote" color="textSecondary" numberOfLines={1} style={{ fontWeight: '600' }}>
          {label} · {day}
        </AppText>
        {entry.title ? (
          <AppText variant="bodyStrong" numberOfLines={1}>
            {entry.title}
          </AppText>
        ) : null}
        {preview ? (
          <AppText numberOfLines={2} style={entry.body ? undefined : { fontStyle: 'italic' }}>
            {preview}
          </AppText>
        ) : null}
        {origin ? (
          <AppText variant="footnote" color="textSecondary" numberOfLines={1}>
            {origin}
          </AppText>
        ) : null}
      </View>
      <ChevronRight size={18} color={colors.chevron} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1, minWidth: 0 },
});
