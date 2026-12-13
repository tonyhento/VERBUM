import { ALargeSmall, Minus, Plus, UnfoldVertical } from 'lucide-react-native';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText, IconButton, ListGroup, SegmentedControl, Tile } from '@/components';
import { FONT_LABEL } from '@/features/settings/labels';
import { usePreferencesStore } from '@/state/preferencesStore';
import { readerFontSize, useTheme, type ReaderFontFamily } from '@/theme';

const FONTS: readonly ReaderFontFamily[] = ['serif', 'sans'];

/**
 * Fonte, tamanho e entrelinha do texto bíblico (D-036). Um só conjunto de
 * controles e uma só preferência: usado na folha do leitor (botão Aa) e em
 * Configurações → Leitura.
 */
export function ReaderAppearanceControls({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors, fonts, layout, radii, spacing, opacity } = useTheme();
  const size = usePreferencesStore((s) => s.readerFontSize);
  const lineHeight = usePreferencesStore((s) => s.readerLineHeight);
  const family = usePreferencesStore((s) => s.readerFontFamily);
  const { setReaderFontSize, setReaderLineHeight, setReaderFontFamily } =
    usePreferencesStore.getState();

  return (
    <View style={[{ gap: spacing.lg }, style]}>
      <View style={{ gap: spacing.sm }}>
        <AppText variant="eyebrow" color="textSecondary" accessibilityRole="header">
          Fonte
        </AppText>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Fonte do texto bíblico"
          style={[styles.fonts, { gap: spacing.sm }]}
        >
          {FONTS.map((value) => {
            const selected = value === family;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ selected, checked: selected }}
                accessibilityLabel={FONT_LABEL[value]}
                onPress={() => setReaderFontFamily(value)}
                style={({ pressed }) => [
                  styles.font,
                  {
                    minHeight: layout.listItemMinHeight + spacing.xl,
                    borderRadius: radii.card,
                    padding: spacing.md,
                    gap: spacing.xxs,
                    borderWidth: 2,
                    borderColor: selected ? colors.brand : colors.separator,
                    backgroundColor: selected ? colors.brandTint : colors.surface,
                    opacity: pressed ? opacity.pressed : 1,
                  },
                ]}
              >
                <AppText
                  variant="fontSample"
                  style={value === 'serif' ? { fontFamily: fonts.serifRegular } : undefined}
                >
                  Aa
                </AppText>
                <AppText variant="footnote" color={selected ? 'textPrimary' : 'textSecondary'}>
                  {FONT_LABEL[value]}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="eyebrow" color="textSecondary" accessibilityRole="header">
          Tipografia
        </AppText>
        <ListGroup>
          <View style={[styles.row, rowPadding(spacing), { gap: spacing.md }]}>
            <Tile icon={ALargeSmall} />
            <AppText variant="bodyStrong" style={styles.flex}>
              Tamanho do texto
            </AppText>
            <IconButton
              icon={Minus}
              transparent
              accessibilityLabel="Diminuir texto"
              disabled={size <= readerFontSize.min}
              onPress={() => setReaderFontSize(size - readerFontSize.step)}
            />
            <AppText
              variant="bodyStrong"
              accessibilityLabel={`Tamanho ${size}`}
              style={[styles.value, { minWidth: spacing.xxxl }]}
            >
              {size}
            </AppText>
            <IconButton
              icon={Plus}
              transparent
              accessibilityLabel="Aumentar texto"
              disabled={size >= readerFontSize.max}
              onPress={() => setReaderFontSize(size + readerFontSize.step)}
            />
          </View>
          <View style={[rowPadding(spacing), { gap: spacing.md }]}>
            <View style={[styles.row, { gap: spacing.md }]}>
              <Tile icon={UnfoldVertical} />
              <AppText variant="bodyStrong" style={styles.flex}>
                Espaçamento entre linhas
              </AppText>
            </View>
            <SegmentedControl
              accessibilityLabel="Espaçamento entre linhas"
              value={lineHeight}
              onChange={setReaderLineHeight}
              options={[
                { value: 'compact', label: 'Compacto' },
                { value: 'regular', label: 'Padrão' },
                { value: 'relaxed', label: 'Amplo' },
              ]}
            />
          </View>
        </ListGroup>
      </View>
    </View>
  );
}

const rowPadding = (spacing: { lg: number; md: number }) => ({
  paddingHorizontal: spacing.lg - 1,
  paddingVertical: spacing.md - 1,
});

const styles = StyleSheet.create({
  fonts: { flexDirection: 'row' },
  font: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  value: { textAlign: 'center' },
});
