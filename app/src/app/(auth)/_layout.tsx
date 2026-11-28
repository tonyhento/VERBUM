import { Stack } from 'expo-router';

import { useTheme } from '@/theme';

/** Rotas de autenticação (D-004, D-005). Estrutura apenas; nenhum serviço configurado. */
export default function AuthLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.onboardingBackground },
        headerStyle: { backgroundColor: colors.onboardingBackground },
        headerTintColor: colors.brand,
        headerShadowVisible: false,
        headerTitle: '',
      }}
    >
      <Stack.Screen name="entrar" />
    </Stack>
  );
}
