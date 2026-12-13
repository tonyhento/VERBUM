import Constants from 'expo-constants';
import { useRouter, type Href } from 'expo-router';
import { Bell, BookOpenText, Info, LogIn, LogOut, SunMoon, UserRound } from 'lucide-react-native';
import { Image, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Card, ListItem, Screen } from '@/components';
import { LUMI_ART } from '@/components/lumiArt';
import { PROVIDER_LABEL, useSignOutConfirm } from '@/features/account/useSignOut';
import { lumiRoute } from '@/features/lumi/navigation';
import { SettingsGroup } from '@/features/settings/SettingsGroup';
import {
  FONT_LABEL,
  remindersSummary,
  settingsRoutes,
  THEME_LABEL,
} from '@/features/settings/labels';
import { useAuthStore } from '@/state/authStore';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useTheme } from '@/theme';

/**
 * Configurações (D-067): cartão da pessoa no topo e grupos em lista — Conta,
 * Preferências e Sobre. Cada linha mostra o valor atual e abre o ajuste.
 */
export default function SettingsScreen() {
  const router = useRouter();
  const { colors, layout, radii, spacing } = useTheme();
  const status = useAuthStore((s) => s.status);
  const account = useAuthStore((s) => s.account);
  const displayName = usePreferencesStore((s) => s.displayName);
  const theme = usePreferencesStore((s) => s.themePreference);
  const family = usePreferencesStore((s) => s.readerFontFamily);
  const size = usePreferencesStore((s) => s.readerFontSize);
  const reminders = usePreferencesStore((s) => s.reminders);
  const confirmSignOut = useSignOutConfirm();

  const signedIn = status === 'signedIn' && account;
  const isAccount = status === 'signedIn' || status === 'expired';
  const name =
    displayName || (signedIn ? account.name : null) || (isAccount ? 'Sua conta' : 'Visitante');
  const detail = signedIn
    ? (account.email ?? PROVIDER_LABEL[account.provider])
    : status === 'expired'
      ? 'Sessão encerrada'
      : 'Usando sem conta';
  const go = (href: string) => () => router.push(href as Href);
  const version = Constants.expoConfig?.version ?? '0.1.0';

  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={{ gap: spacing.xl }}>
        <Card>
          <View
            accessible
            accessibilityLabel={`${name}, ${detail}`}
            style={[styles.row, { gap: spacing.lg }]}
          >
            <Avatar name={displayName || (signedIn ? (account.name ?? '') : '')} size={56} />
            <View style={styles.flex}>
              <AppText variant="title" numberOfLines={1}>
                {name}
              </AppText>
              <AppText color="textSecondary" numberOfLines={1}>
                {detail}
              </AppText>
            </View>
          </View>
        </Card>

        <SettingsGroup title="Conta">
          {signedIn ? (
            <ListItem
              icon={UserRound}
              title="Forma de entrar"
              value={PROVIDER_LABEL[account.provider].replace('Conta ', '')}
              chevron={false}
            />
          ) : null}
          {status === 'signedIn' ? (
            <ListItem icon={LogOut} title="Sair da conta" onPress={confirmSignOut} />
          ) : status === 'expired' ? (
            <ListItem icon={LogIn} title="Entrar novamente" onPress={go('/entrar')} />
          ) : (
            <ListItem
              icon={UserRound}
              title="Entrar ou criar conta"
              subtitle="Opcional"
              onPress={go('/entrar')}
            />
          )}
        </SettingsGroup>

        <SettingsGroup title="Preferências">
          <ListItem
            icon={SunMoon}
            title="Aparência"
            value={THEME_LABEL[theme]}
            onPress={go(settingsRoutes.appearance)}
          />
          <ListItem
            icon={BookOpenText}
            title="Leitura"
            value={`${FONT_LABEL[family]} · ${size}`}
            onPress={go(settingsRoutes.reading)}
          />
          <ListItem
            icon={Bell}
            title="Notificações"
            value={remindersSummary(reminders)}
            onPress={go(settingsRoutes.notifications)}
          />
        </SettingsGroup>

        <SettingsGroup title="Sobre">
          <ListItem
            icon={Info}
            title="Sobre o VERBUM"
            value={version}
            onPress={go(settingsRoutes.about)}
          />
          <ListItem
            title="Conheça a Lumi"
            leading={
              <View
                style={{
                  width: layout.tileSize,
                  height: layout.tileSize,
                  borderRadius: radii.tile,
                  backgroundColor: colors.brandTint,
                  overflow: 'hidden',
                }}
              >
                <Image
                  source={LUMI_ART.diario}
                  accessible={false}
                  accessibilityIgnoresInvertColors
                  style={styles.thumb}
                />
              </View>
            }
            onPress={go(lumiRoute as string)}
          />
        </SettingsGroup>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, gap: 2 },
  thumb: { width: '100%', height: '100%' },
});
