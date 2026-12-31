import { useFonts } from 'expo-font';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as NavigationThemeProvider,
  usePathname,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { startAccountSession } from '@/cloud/bootstrap';
import { BrandMark, ErrorState, SideNav, Toast } from '@/components';
import { DatabaseProvider, type Databases } from '@/database/DatabaseProvider';
import { createOwnerRepository } from '@/repositories/ownerRepository';
import {
  createOwnerSettingsRepository,
  createSettingsRepository,
} from '@/repositories/settingsRepository';
import { useDesktop } from '@/hooks/useDesktop';
import { configureReminderHandler, reapplyReminders } from '@/services/reminders';
import { usePreferencesStore } from '@/state/preferencesStore';
import { ThemeProvider, useTheme } from '@/theme';
import { appFonts } from '@/theme/fonts';

/**
 * As abas são sempre a base da pilha. Sem esta âncora, o Expo Go (que abre o
 * app por `exp://IP:8081`, sem caminho) podia iniciar direto em `/entrar`,
 * sem nenhuma tela para onde voltar.
 */
export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  const themePreference = usePreferencesStore((state) => state.themePreference);

  return (
    <SafeAreaProvider>
      <ThemeProvider preference={themePreference}>
        <DatabaseProvider
          fallback={<BootScreen />}
          renderError={(error, retry) => <BootError error={error} onRetry={retry} />}
          onReady={loadPreferences}
        >
          {fontsLoaded || fontError ? <RootStack /> : <BootScreen />}
        </DatabaseProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

/**
 * Carrega as preferências do aparelho e da identidade ativa (visitante por padrão) e
 * inicia a sessão da conta em segundo plano: a abertura nunca espera a rede.
 */
async function loadPreferences({ user }: Databases) {
  const owner = await createOwnerRepository(user).getActiveOwner();
  await usePreferencesStore.getState().hydrate({
    device: createSettingsRepository(user),
    owner: createOwnerSettingsRepository(user, owner.id),
  });
  void startAccountSession(user);
  // Garante que os lembretes ligados continuam agendados (D-071).
  reapplyReminders(usePreferencesStore.getState().reminders).catch(() => undefined);
}

function RootStack() {
  const { colors, scheme } = useTheme();
  // Menu lateral só no computador, e não na tela de entrada.
  const desktop = useDesktop();
  const path = usePathname();
  const sideNav = desktop && path !== '/entrar';
  // Seções do menu lateral não precisam de "voltar".
  const section = desktop ? { headerLeft: () => null, headerBackVisible: false } : {};
  // Fundo da janela nativa acompanha o tema: sem clarão branco atrás das telas,
  // do teclado e das transições no tema escuro.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => undefined);
  }, [colors.background]);
  useEffect(() => {
    configureReminderHandler();
  }, []);
  // Tema da navegação (fundo das transições, cartões e modais) igual ao do app.
  const navigationTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.brand,
        background: colors.background,
        card: colors.background,
        text: colors.textPrimary,
        border: colors.separator,
        notification: colors.brand,
      },
    };
  }, [scheme, colors]);
  return (
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <View style={styles.shell}>
        {sideNav ? <SideNav /> : null}
        <View style={styles.main}>
          <Stack
            screenOptions={{
              contentStyle: { backgroundColor: colors.background },
              headerStyle: { backgroundColor: colors.background },
              headerTintColor: colors.brand,
              headerTitleStyle: { color: colors.textPrimary },
              headerShadowVisible: false,
              headerBackButtonDisplayMode: 'minimal',
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="diario" options={{ title: 'Diário', ...section }} />
            <Stack.Screen name="caminhada" options={{ title: '', headerShown: !desktop }} />
            <Stack.Screen name="explorar" options={{ title: '', headerShown: !desktop }} />
            <Stack.Screen name="configuracoes/index" options={{ title: 'Configurações' }} />
            <Stack.Screen name="configuracoes/aparencia" options={{ title: 'Aparência' }} />
            <Stack.Screen name="configuracoes/leitura" options={{ title: 'Leitura' }} />
            <Stack.Screen name="configuracoes/notificacoes" options={{ title: 'Notificações' }} />
            <Stack.Screen name="configuracoes/sobre" options={{ title: 'Sobre o VERBUM' }} />
            <Stack.Screen name="livro/[book]" options={{ title: '' }} />
            <Stack.Screen name="leitura/[book]/[chapter]" options={{ headerShown: false }} />
            <Stack.Screen name="devocional/[date]" options={{ headerShown: false }} />
            <Stack.Screen name="catalogo/[id]" options={{ headerShown: false }} />
            <Stack.Screen name="categoria/[slug]" options={{ title: 'Explorar' }} />
            <Stack.Screen name="conteudo/[id]" options={{ title: 'Explorar' }} />
            <Stack.Screen name="conteudo/[id]/etapa/[step]" options={{ title: 'Etapa' }} />
            <Stack.Screen name="plano/[id]" options={{ title: 'Plano' }} />
            <Stack.Screen name="plano/[id]/dia/[day]" options={{ title: 'Plano' }} />
            <Stack.Screen name="salvos" options={{ title: 'Salvos' }} />
            <Stack.Screen name="busca" options={{ title: 'Buscar' }} />
            <Stack.Screen name="favoritos" options={{ title: 'Favoritos' }} />
            <Stack.Screen name="grifos" options={{ title: 'Grifos' }} />
            <Stack.Screen name="anotacoes" options={{ title: 'Anotações' }} />
            <Stack.Screen name="lumi" options={{ title: 'Conheça a Lumi' }} />
            <Stack.Screen name="registro/[id]" options={{ title: 'Registro' }} />
            <Stack.Screen name="registro/novo" options={{ title: 'Novo registro' }} />
            <Stack.Screen name="registro/[id]/editar" options={{ title: 'Editar registro' }} />
            <Stack.Screen name="caminhada-biblia" options={{ title: 'Leitura por livro' }} />
            <Stack.Screen name="caminhada-historico" options={{ title: 'Histórico' }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false, presentation: 'modal' }} />
          </Stack>
        </View>
      </View>
      <Toast />
    </NavigationThemeProvider>
  );
}

/** Tela de abertura enquanto bancos e fontes carregam. */
function BootScreen() {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.center, { backgroundColor: colors.onboardingBackground }]}
      accessibilityLabel="Carregando o VERBUM"
    >
      <BrandMark size={54} />
    </View>
  );
}

function BootError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { colors, spacing } = useTheme();
  return (
    <View style={[styles.center, { backgroundColor: colors.background, padding: spacing.xxl }]}>
      <BrandMark />
      <ErrorState
        title="Não foi possível abrir o VERBUM"
        message={
          Platform.OS === 'web'
            ? 'Se o VERBUM estiver aberto em outra aba ou janela, feche a outra e tente novamente. Seus dados continuam guardados neste navegador.'
            : 'Seus dados continuam guardados neste aparelho. Tente novamente; se o problema continuar, feche e abra o app.'
        }
        detail={error.message}
        // na web o banco só reabre com a página recarregada
        onRetry={Platform.OS === 'web' ? () => window.location.reload() : onRetry}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, flexDirection: 'row' },
  main: { flex: 1, minWidth: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
