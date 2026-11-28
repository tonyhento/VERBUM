import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText, BrandMark, Button, Screen, UpcomingCard } from '@/components';
import { useTheme } from '@/theme';

/**
 * Entrada da autenticação. Na Etapa 1 não há serviço configurado: a tela
 * informa isso com clareza e só oferece o que já funciona (usar sem conta).
 */
export default function SignInScreen() {
  const router = useRouter();
  const { spacing } = useTheme();
  // Fecha a tela se houver para onde voltar; senão, leva ao Início.
  const continueAsGuest = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={[styles.brand, { gap: spacing.md, marginBottom: spacing.xxl }]}>
        <BrandMark size={54} />
        <AppText
          variant="welcomeTitle"
          color="onboardingText"
          style={styles.center}
          accessibilityRole="header"
        >
          Sua conta no VERBUM
        </AppText>
      </View>
      <View style={{ gap: spacing.md }}>
        <UpcomingCard
          stage="Etapa de autenticação"
          title="Entrar ou criar conta"
          description="Entrar com Apple (iPhone), Google ou e-mail com código chega em uma próxima etapa. Tudo no VERBUM já pode ser usado sem conta."
        />
        <Button label="Continuar sem conta" onPress={continueAsGuest} fullWidth />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', paddingTop: 24 },
  center: { textAlign: 'center' },
});
