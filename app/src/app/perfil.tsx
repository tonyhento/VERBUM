import { useRouter } from 'expo-router';
import { LogIn, LogOut, Settings, UserRound } from 'lucide-react-native';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Card, ListGroup, ListItem, Screen, SectionHeader } from '@/components';
import { BIBLE_DB_BUILD_ID } from '@/database/bibleDatabase';
import { useAuthStore, type AuthProvider } from '@/state/authStore';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useToastStore } from '@/state/toastStore';
import { useTheme } from '@/theme';

const PROVIDER_LABEL: Record<AuthProvider, string> = {
  google: 'Conta Google',
  email: 'Conta com e-mail',
  other: 'Conta VERBUM',
};

/** Perfil contextual (aberto pelo avatar): identidade, conta e configurações. */
export default function ProfileScreen() {
  const router = useRouter();
  const displayName = usePreferencesStore((state) => state.displayName);
  const status = useAuthStore((s) => s.status);
  const account = useAuthStore((s) => s.account);
  const signOut = useAuthStore((s) => s.signOut);
  const showToast = useToastStore((s) => s.show);
  const { spacing } = useTheme();

  const isAccount = status === 'signedIn' || status === 'expired';
  const subtitle =
    status === 'signedIn'
      ? (account?.email ?? (account ? PROVIDER_LABEL[account.provider] : 'Conta conectada'))
      : status === 'expired'
        ? 'Sessão encerrada'
        : 'Usando sem conta';

  const confirmSignOut = () => {
    if (!signOut) return;
    Alert.alert(
      'Sair da conta neste aparelho?',
      'Os registros desta conta continuam guardados aqui e voltam quando você entrar de novo. Enquanto isso, o VERBUM volta ao modo visitante.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            showToast('Você saiu da conta neste aparelho');
          },
        },
      ],
    );
  };

  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={{ gap: spacing.xl }}>
        <Card>
          <View style={[styles.identity, { gap: spacing.md + 2 }]}>
            <Avatar name={displayName} size={52} />
            <View style={styles.identityText}>
              <AppText variant="title">
                {displayName || (isAccount ? 'Sua conta' : 'Visitante')}
              </AppText>
              <AppText color="textSecondary">{subtitle}</AppText>
              {status === 'signedIn' && account?.email ? (
                <AppText variant="footnote" color="textSecondary">
                  {PROVIDER_LABEL[account.provider]}
                </AppText>
              ) : null}
            </View>
          </View>
          {status === 'expired' ? (
            <AppText
              color="textSecondary"
              style={{ marginTop: spacing.md }}
              accessibilityLiveRegion="polite"
            >
              Sua sessão terminou. Seus registros continuam neste aparelho; entre de novo para
              voltar a usar sua conta.
            </AppText>
          ) : null}
        </Card>
        <View>
          <SectionHeader title="Conta e preferências" />
          <ListGroup>
            {status === 'signedIn' ? (
              <ListItem icon={LogOut} title="Sair da conta" onPress={confirmSignOut} />
            ) : status === 'expired' ? (
              <>
                <ListItem
                  icon={LogIn}
                  title="Entrar novamente"
                  onPress={() => router.push('/entrar')}
                />
                <ListItem
                  icon={UserRound}
                  title="Usar como visitante"
                  subtitle="Os registros da conta ficam guardados neste aparelho"
                  onPress={confirmSignOut}
                />
              </>
            ) : (
              <ListItem
                icon={UserRound}
                title="Entrar ou criar conta"
                subtitle="Opcional"
                onPress={() => router.push('/entrar')}
              />
            )}
            <ListItem
              icon={Settings}
              title="Configurações"
              onPress={() => router.push('/configuracoes')}
            />
          </ListGroup>
        </View>
        <AppText variant="footnote" color="textSecondary" style={styles.version}>
          {`VERBUM 0.1.0 · Bíblia ${BIBLE_DB_BUILD_ID}`}
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center' },
  identityText: { flex: 1, gap: 2 },
  version: { textAlign: 'center' },
});
