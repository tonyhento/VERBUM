import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDesktop } from '@/hooks/useDesktop';

/** Duas colunas no computador; no celular, uma embaixo da outra com o mesmo espaço. */
export function Columns({
  children,
  side,
  gap,
}: {
  children: ReactNode;
  side: ReactNode;
  gap: number;
}) {
  const desktop = useDesktop();
  return (
    <View style={[desktop && styles.row, { gap: desktop ? 32 : gap }]}>
      <View style={[desktop && styles.main, { gap }]}>{children}</View>
      <View style={[desktop && styles.side, { gap }]}>{side}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  main: { flex: 3, minWidth: 0 },
  side: { flex: 2, minWidth: 0 },
});
