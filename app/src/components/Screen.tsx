import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDesktop } from '@/hooks/useDesktop';
import { useTheme } from '@/theme';

import { Header } from './Header';

export interface ScreenProps {
  children: ReactNode;
  /**
   * Mostra o cabeçalho com a marca e o perfil (abas principais). Sem ele, a tela
   * fica sob o cabeçalho nativo da pilha, que já respeita a área segura.
   */
  withHeader?: boolean;
  /** Reserva espaço para a barra de abas flutuante. */
  withTabBar?: boolean;
  /** Fundo da tela: padrão do app ou o linho das telas de boas-vindas (.onboarding). */
  tone?: 'default' | 'onboarding';
  /**
   * Barra superior própria (ex.: `TopBar` com voltar e título) no lugar do cabeçalho
   * da marca. Respeita a área segura do topo.
   */
  topBar?: ReactNode;
  /** No computador, usa a largura toda do conteúdo em vez da coluna de leitura. */
  wide?: boolean;
}

/** Estrutura padrão de tela: área segura, cabeçalho opcional e rolagem. */
export function Screen({
  children,
  withHeader = true,
  withTabBar = true,
  tone = 'default',
  topBar,
  wide = false,
}: ScreenProps) {
  const { colors, layout } = useTheme();
  const desktop = useDesktop();
  return (
    <SafeAreaView
      edges={withHeader || topBar ? ['top', 'left', 'right'] : ['left', 'right']}
      style={[
        styles.root,
        {
          backgroundColor: tone === 'onboarding' ? colors.onboardingBackground : colors.background,
        },
      ]}
    >
      {desktop ? null : (topBar ?? (withHeader && <Header />))}
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: desktop ? 40 : layout.screenPadding,
          paddingTop: desktop ? 36 : layout.screenPaddingTop,
          paddingBottom: desktop
            ? 56
            : withTabBar
              ? layout.tabBarClearance
              : layout.screenPadding * 2,
        }}
      >
        <View
          style={[
            styles.content,
            { maxWidth: desktop && wide ? layout.contentMaxWidth : layout.readingMaxWidth },
          ]}
        >
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { width: '100%', alignSelf: 'center' },
});
