import {
  Bookmark,
  Copy,
  Eraser,
  NotebookPen,
  Share2,
  StickyNote,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, BottomSheet } from '@/components';
import { HIGHLIGHT_COLORS, highlightLabels, useTheme, type HighlightColor } from '@/theme';
import type { NoteRecord } from '@/types/userData';

function ActionButton({
  icon: Icon,
  label,
  onPress,
  active,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  const { colors, radii, icons, spacing, layout } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        {
          minHeight: layout.touchTarget + 20,
          gap: spacing.xs,
          borderRadius: radii.control,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.actionIcon,
          { backgroundColor: active ? colors.brand : colors.brandTint, borderRadius: radii.pill },
        ]}
      >
        <Icon
          size={icons.size}
          color={active ? colors.textOnBrand : colors.brand}
          fill={active ? colors.textOnBrand : 'none'}
          strokeWidth={icons.strokeWidth}
        />
      </View>
      <AppText
        variant="caption"
        color="textSecondary"
        style={styles.actionLabel}
        maxFontSizeMultiplier={1.3}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

export interface VerseActionsPanelProps {
  visible: boolean;
  reference: string;
  /** Cor comum a todos os versículos selecionados, se houver. */
  activeColor?: HighlightColor;
  anyHighlighted: boolean;
  allFavorite: boolean;
  /** Anotações que tocam a seleção (para editar). */
  notes: NoteRecord[];
  hasExactNote: boolean;
  onHighlight: (color: HighlightColor) => void;
  onRemoveHighlight: () => void;
  onToggleFavorite: () => void;
  onCopy: () => void;
  onShare: () => void;
  onNote: () => void;
  onEditNote: (note: NoteRecord) => void;
  onJournal: () => void;
  onClose: () => void;
}

/**
 * Painel de ações do versículo, ancorado na base sem escurecer o texto
 * (D-029): o leitor continua tocável para estender a seleção (D-030).
 */
export function VerseActionsPanel(props: VerseActionsPanelProps) {
  const { colors, highlights, layout, spacing } = useTheme();
  return (
    <BottomSheet
      visible={props.visible}
      onClose={props.onClose}
      modal={false}
      title={props.reference}
      testID="verse-actions"
    >
      <View
        style={{ paddingHorizontal: layout.screenPadding, gap: spacing.lg, paddingTop: spacing.sm }}
      >
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Cor do grifo"
          style={[styles.swatches, { gap: spacing.md }]}
        >
          {HIGHLIGHT_COLORS.map((color) => {
            const selected = props.activeColor === color;
            return (
              <Pressable
                key={color}
                accessibilityRole="radio"
                accessibilityLabel={`Grifar em ${highlightLabels[color].toLowerCase()}`}
                accessibilityState={{ selected, checked: selected }}
                onPress={() => props.onHighlight(color)}
                hitSlop={4}
                style={[
                  styles.swatch,
                  {
                    backgroundColor: highlights[color],
                    borderColor: selected ? colors.brand : colors.separator,
                    borderWidth: selected ? 3 : 1,
                  },
                ]}
              />
            );
          })}
          {props.anyHighlighted ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remover grifo"
              onPress={props.onRemoveHighlight}
              hitSlop={4}
              style={[
                styles.swatch,
                styles.center,
                { borderColor: colors.separator, borderWidth: 1 },
              ]}
            >
              <Eraser size={18} color={colors.textSecondary} strokeWidth={1.8} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.actions}>
          <ActionButton
            icon={Bookmark}
            active={props.allFavorite}
            label={props.allFavorite ? 'Remover dos favoritos' : 'Favoritar'}
            onPress={props.onToggleFavorite}
          />
          <ActionButton icon={Copy} label="Copiar" onPress={props.onCopy} />
          <ActionButton icon={Share2} label="Compartilhar" onPress={props.onShare} />
          <ActionButton
            icon={StickyNote}
            label={props.hasExactNote ? 'Editar anotação' : 'Anotar'}
            onPress={props.onNote}
          />
          <ActionButton icon={NotebookPen} label="Adicionar ao Diário" onPress={props.onJournal} />
        </View>

        {props.notes.length > 0 ? (
          <View style={{ gap: spacing.xs }}>
            <AppText variant="eyebrow" color="textSecondary">
              Anotações neste trecho
            </AppText>
            {props.notes.map((note) => (
              <Pressable
                key={note.id}
                accessibilityRole="button"
                accessibilityLabel={`Editar anotação: ${note.body}`}
                onPress={() => props.onEditNote(note)}
                style={{ minHeight: layout.touchTarget, justifyContent: 'center' }}
              >
                <AppText numberOfLines={2}>{note.body}</AppText>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  swatches: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  swatch: { width: 36, height: 36, borderRadius: 18 },
  center: { alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  action: { flex: 1, alignItems: 'center', paddingHorizontal: 2 },
  actionIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { textAlign: 'center' },
});
