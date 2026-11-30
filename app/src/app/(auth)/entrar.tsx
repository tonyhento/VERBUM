import { useRouter } from 'expo-router';
import { Mail, RefreshCw, ShieldCheck, Smartphone, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText, Screen } from '@/components';
import { WelcomeButton } from '@/features/account/components/WelcomeButton';
import { SIGN_IN_METHODS } from '@/features/account/methods';
import { useAuthStore } from '@/state/authStore';
import { useTheme } from '@/theme';

const BENEFITS: { icon: LucideIcon; text: string }[] = [
  { icon: ShieldCheck, text: 'Preservar seus registros pessoais' },
  { icon: Smartphone, text: 'Recuperar seus dados em outro aparelho' },
  { icon: RefreshCw, text: 'Sincronizar sua caminhada' },
];

/**
 * Entrada da conta (Etapa 6.2), na linguagem da tela de boas-vindas do protótipo.
 * A conta é opcional: "Continuar sem conta" mantém tudo funcionando no aparelho.
 * Google (6.3) e e-mail (6.4) só ficam ativos quando estiverem configurados de verdade.
 */
export default function SignInScreen() {
  const router = useRouter();
  const { colors, spacing, layout, radii } = useTheme();
  const status = useAuthStore((s) => s.status);
  const cloudAvailable = useAuthStore((s) => s.cloudAvailable);
  const account = useAuthStore((s) => s.account);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const iconColor = colors.onboardingText;

  return (
    <Screen withHeader={false} withTabBar={false} tone="onboarding">
      <View style={[styles.page, { gap: spacing.xxl }]}>
        <View
          style={[styles.brand, { gap: spacing.sm + 2 }]}
          accessible
          accessibilityLabel="VERBUM"
        >
          <View
            style={[
              styles.mark,
              {
                width: layout.welcomeMarkSize,
                height: layout.welcomeMarkSize,
                borderRadius: radii.control,
                borderColor: colors.onboardingText,
              },
            ]}
          >
            <AppText variant="welcomeMark" color="onboardingText">
              V
            </AppText>
          </View>
          <AppText variant="welcomeBrand" color="onboardingText">
            VERBUM
          </AppText>
        </View>

        <View style={{ gap: spacing.lg }}>
          <AppText
            variant="welcomeTitle"
            color="onboardingText"
            style={styles.center}
            accessibilityRole="header"
          >
            {'Um momento\ncom Deus'}
          </AppText>

          {status === 'signedIn' ? (
            <AppText color="onboardingTextSecondary" style={styles.center}>
              {account?.email
                ? `Você está conectado como ${account.email}.`
                : 'Você já está conectado à sua conta.'}
            </AppText>
          ) : (
            <View style={{ gap: spacing.md }}>
              {status === 'expired' ? (
                <AppText
                  color="onboardingText"
                  style={styles.center}
                  accessibilityLiveRegion="polite"
                >
                  Sua sessão terminou. Seus registros continuam neste aparelho; entre de novo para
                  voltar a usar sua conta.
                </AppText>
              ) : null}
              <AppText color="onboardingTextSecondary" style={styles.center}>
                Com uma conta, você pode:
              </AppText>
              <View style={{ gap: spacing.sm + 2 }}>
                {BENEFITS.map(({ icon: Icon, text }) => (
                  <View key={text} style={[styles.benefit, { gap: spacing.md }]}>
                    <Icon size={20} color={iconColor} strokeWidth={1.8} />
                    <AppText color="onboardingText" style={styles.flex}>
                      {text}
                    </AppText>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        <View style={{ gap: spacing.md }}>
          {status === 'signedIn' ? (
            <WelcomeButton variant="guest" label="Voltar" onPress={close} />
          ) : (
            <>
              {cloudAvailable ? (
                <>
                  <WelcomeButton
                    variant="outline"
                    label="Continuar com Google"
                    leading={
                      <AppText variant="title" color="onboardingText">
                        G
                      </AppText>
                    }
                    disabled={!SIGN_IN_METHODS.google}
                    note={SIGN_IN_METHODS.google ? undefined : 'Em breve'}
                  />
                  <WelcomeButton
                    variant="outline"
                    label="Continuar com e-mail"
                    leading={<Mail size={20} color={iconColor} strokeWidth={1.8} />}
                    disabled={!SIGN_IN_METHODS.email}
                    note={SIGN_IN_METHODS.email ? undefined : 'Em breve'}
                  />
                </>
              ) : null}
              <WelcomeButton
                variant="guest"
                label="Continuar sem conta"
                accessibilityHint="Volta ao app; tudo continua funcionando neste aparelho"
                onPress={close}
              />
              <AppText variant="footnote" color="onboardingTextSecondary" style={styles.center}>
                {cloudAvailable
                  ? 'A conta é opcional. Sem ela, o VERBUM continua completo neste aparelho.'
                  : 'Entrar com uma conta ainda não está disponível nesta versão. Tudo continua funcionando neste aparelho.'}
              </AppText>
            </>
          )}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: 24 }, // .welcome-screen padding-top (telas baixas)
  brand: { alignItems: 'center' },
  mark: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  benefit: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
