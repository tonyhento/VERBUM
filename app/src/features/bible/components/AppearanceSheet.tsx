import { BottomSheet } from '@/components';
import { useTheme } from '@/theme';

import { ReaderAppearanceControls } from './ReaderAppearanceControls';

/**
 * Aparência da leitura (D-036). Ancorada sem fundo escuro para que o texto
 * atrás mostre cada ajuste na hora. Tudo é salvo por identidade. Os mesmos
 * controles aparecem em Configurações → Leitura.
 */
export function AppearanceSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { layout, spacing } = useTheme();
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      modal={false}
      title="Aparência da leitura"
      testID="appearance-sheet"
    >
      <ReaderAppearanceControls
        style={{ paddingHorizontal: layout.screenPadding, paddingTop: spacing.sm }}
      />
    </BottomSheet>
  );
}
