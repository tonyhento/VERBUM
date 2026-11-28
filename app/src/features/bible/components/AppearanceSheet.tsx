import { Minus, Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText, BottomSheet, IconButton, SegmentedControl } from '@/components';
import { usePreferencesStore } from '@/state/preferencesStore';
import { readerFontSize, useTheme } from '@/theme';

/**
 * Aparência da leitura (D-036). Ancorada sem fundo escuro para que o texto
 * atrás mostre cada ajuste na hora. Tudo é salvo por identidade.
 */
export function AppearanceSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { layout, spacing } = useTheme();
  const size = usePreferencesStore((s) => s.readerFontSize);
  const lineHeight = usePreferencesStore((s) => s.readerLineHeight);
  const family = usePreferencesStore((s) => s.readerFontFamily);
  const { setReaderFontSize, setReaderLineHeight, setReaderFontFamily } =
    usePreferencesStore.getState();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      modal={false}
      title="Aparência da leitura"
      testID="appearance-sheet"
    >
      <View
        style={{ paddingHorizontal: layout.screenPadding, gap: spacing.lg, paddingTop: spacing.sm }}
      >
        <View style={styles.row}>
          <AppText variant="bodyStrong" style={styles.flex}>
            Tamanho do texto
          </AppText>
          <IconButton
            icon={Minus}
            accessibilityLabel="Diminuir texto"
            disabled={size <= readerFontSize.min}
            onPress={() => setReaderFontSize(size - readerFontSize.step)}
          />
          <AppText
            variant="bodyStrong"
            accessibilityLabel={`Tamanho ${size}`}
            style={[styles.value, { minWidth: layout.touchTarget }]}
          >
            {size}
          </AppText>
          <IconButton
            icon={Plus}
            accessibilityLabel="Aumentar texto"
            disabled={size >= readerFontSize.max}
            onPress={() => setReaderFontSize(size + readerFontSize.step)}
          />
        </View>
        <View style={{ gap: spacing.sm }}>
          <AppText variant="bodyStrong">Espaçamento entre linhas</AppText>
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
        <View style={{ gap: spacing.sm }}>
          <AppText variant="bodyStrong">Fonte</AppText>
          <SegmentedControl
            accessibilityLabel="Fonte do texto bíblico"
            value={family}
            onChange={setReaderFontFamily}
            options={[
              { value: 'serif', label: 'Serifada' },
              { value: 'sans', label: 'Sem serifa' },
            ]}
          />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  value: { textAlign: 'center' },
});
