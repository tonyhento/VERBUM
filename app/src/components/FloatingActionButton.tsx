import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

/**
 * Botão circular de ação principal (.journal-add do protótipo): 58 pt,
 * verde, acima da barra de abas (quando houver) e respeitando a área segura.
 */
export function FloatingActionButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  aboveTabBar = true,
  hint,
}: {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  /** A tela tem a barra de abas embaixo (abas principais). */
  aboveTabBar?: boolean;
  /**
   * Convite curto acima do botão, com uma seta tracejada apontando para ele
   * (Diário vazio, D-065). Some quando a tela deixa de estar vazia.
   */
  hint?: string;
}) {
  const { colors, layout, elevation, opacity } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBar = aboveTabBar
    ? layout.tabBarItemHeight + layout.tabBarPadding * 2 + layout.tabBarBottomGap
    : 0;
  const right = Math.max(18, insets.right);
  const bottom = insets.bottom + tabBar + 17;
  return (
    <>
      {hint ? (
        <View
          pointerEvents="none"
          style={[
            styles.hint,
            // A ponta da seta fica logo acima e à esquerda do botão.
            { right: right + layout.fabSize - ARROW_TIP.right, bottom: bottom + layout.fabSize - ARROW_TIP.bottom },
          ]}
        >
          <AppText variant="footnote" color="textSecondary" style={styles.hintText}>
            {hint}
          </AppText>
          <Svg
            width={ARROW.width}
            height={ARROW.height}
            viewBox={`0 0 ${ARROW.width} ${ARROW.height}`}
            fill="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Path
              d="M22 4 C18 28 30 50 46 48 C64 46 66 26 52 28 C38 30 44 58 62 64 C72 68 80 72 86 79"
              stroke={colors.textSecondary}
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeDasharray="4 4"
            />
            <Path
              d="M86 79 L76 78 M86 79 L84 69"
              stroke={colors.textSecondary}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
          </Svg>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          styles.root,
          elevation.fab,
          {
            width: layout.fabSize,
            height: layout.fabSize,
            borderRadius: layout.fabSize / 2,
            right,
            bottom,
            backgroundColor: colors.brand,
            shadowColor: colors.shadow,
            opacity: pressed ? opacity.pressed : 1,
          },
        ]}
      >
        <Icon size={28} color={colors.textOnBrand} strokeWidth={2} />
      </Pressable>
    </>
  );
}

/** Seta com uma volta (100 × 86); a ponta fica a 14 pt da direita e 7 pt da base. */
const ARROW = { width: 100, height: 86 } as const;
/** Distâncias da ponta da seta até a borda direita/base do quadro da dica, ajustadas ao botão. */
const ARROW_TIP = { right: 22, bottom: 3 } as const;

const styles = StyleSheet.create({
  root: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  hint: { position: 'absolute', alignItems: 'flex-end', maxWidth: 240 },
  hintText: { textAlign: 'center', marginRight: 20, marginBottom: 2 },
});
