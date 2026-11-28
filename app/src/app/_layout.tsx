import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppText, BrandMark, Toast } from '@/components';
import { DatabaseProvider } from '@/database/DatabaseProvider';
import { createSettingsRepository } from '@/repositories/settingsRepository';
import { usePreferencesStore } from '@/state/preferencesStore';
import { ThemeProvider, useTheme } from '@/theme';
import { appFonts } from '@/theme/fonts';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  const themePreference = usePreferencesStore((state) => state.themePreference);

  return (
    <SafeAreaProvider>
      <ThemeProvider preference={themePreference}>
        <DatabaseProvider
          fallback={<BootScreen />}
          renderError={(error) => <BootError error={error} />}
          onReady={({ user }) =>
            usePreferencesStore.getState().hydrate(createSettingsRepository(user))
          }
        >
          {fontsLoaded || fontError ? <RootStack /> : <BootScreen />}
        </DatabaseProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function RootStack() {
  const { colors, scheme } = useTheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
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
        <Stack.Screen name="perfil" options={{ title: 'Perfil' }} />
      </Stack>
      <Toast />
    </>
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

function BootError({ error }: { error: Error }) {
  const { colors, spacing } = useTheme();
  return (
    <View
      style={[
        styles.center,
        { backgroundColor: colors.background, padding: spacing.xxl, gap: spacing.md },
      ]}
    >
      <BrandMark />
      <AppText variant="title" style={styles.text}>
        Não foi possível abrir o VERBUM
      </AppText>
      <AppText color="textSecondary" style={styles.text}>
        Feche o app e abra novamente. Se o problema continuar, reinstale o aplicativo.
      </AppText>
      {__DEV__ ? (
        <AppText variant="footnote" color="textSecondary" style={styles.text}>
          {error.message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { textAlign: 'center' },
});
