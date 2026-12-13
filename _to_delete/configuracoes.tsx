import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { LogIn, LogOut, UserRound } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Linking, StyleSheet, Switch, View, useColorScheme } from 'react-native';

import {
  AppText,
  Avatar,
  Card,
  Divider,
  FilterChips,
  ListGroup,
  ListItem,
  Screen,
  SectionHeader,
  SegmentedControl,
  TextButton,
} from '@/components';
import { BIBLE_DB_BUILD_ID } from '@/database/bibleDatabase';
import { PROVIDER_LABEL, useSignOutConfirm } from '@/features/account/useSignOut';
import { ReaderAppearanceControls } from '@/features/bible/components/ReaderAppearanceControls';
import {
  formatReminderTime,
  REMINDER_COPY,
  REMINDER_KINDS,
  REMINDER_TIMES,
  type ReminderKind,
  type ReminderSetting,
} from '@/features/reminders/reminders';
import {
  applyReminder,
  getReminderPermission,
  requestReminderPermission,
  type ReminderPermission,
} from '@/services/reminders';
import { useAuthStore } from '@/state/authStore';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useToastStore } from '@/state/toastStore';
import { useTheme, type ThemePreference } from '@/theme';

const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Automático' },
];

const TIME_OPTIONS = REMINDER_TIMES.map((t) => ({
  value: formatReminderTime(t),
  label: formatReminderTime(t),
}));

/**
 * Configurações (PER-02 a PER-05, D-067): Aparência, Leitura, Notificações,
 * Conta e Sobre. Cada ajuste vale na hora e fica salvo no aparelho.
 */
export default function SettingsScreen() {
  const { spacing } = useTheme();
  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={{ gap: spacing.xxl }}>
        <AppearanceSection />
        <ReadingSection />
        <NotificationsSection />
        <AccountSection />
        <AboutSection />
      </View>
    </Screen>
  );
}

function AppearanceSection() {
  const { spacing } = useTheme();
  const preference = usePreferencesStore((s) => s.themePreference);
  const setThemePreference = usePreferencesStore((s) => s.setThemePreference);
  const system = useColorScheme();
  return (
    <View>
      <SectionHeader title="Aparência" />
      <Card style={{ gap: spacing.md }}>
        <SegmentedControl
          accessibilityLabel="Tema"
          value={preference}
          onChange={(value) => void setThemePreference(value)}
          options={THEME_OPTIONS}
        />
        <AppText variant="footnote" color="textSecondary">
          {preference === 'system'
            ? `Acompanha a aparência do aparelho (agora: ${system === 'dark' ? 'escuro' : 'claro'}).`
            : 'O tema vale para todas as telas, mesmo que o aparelho mude de aparência.'}
        </AppText>
      </Card>
    </View>
  );
}

function ReadingSection() {
  const { spacing } = useTheme();
  return (
    <View>
      <SectionHeader title="Leitura" />
      <Card style={{ gap: spacing.md }}>
        <ReaderAppearanceControls />
        <AppText variant="footnote" color="textSecondary">
          Vale para o leitor da Bíblia e o devocional. No leitor, o botão Aa abre os mesmos ajustes.
        </AppText>
      </Card>
    </View>
  );
}

function NotificationsSection() {
  const { spacing } = useTheme();
  const reminders = usePreferencesStore((s) => s.reminders);
  const setReminder = usePreferencesStore((s) => s.setReminder);
  const showToast = useToastStore((s) => s.show);
  const [permission, setPermission] = useState<ReminderPermission | null>(null);

  useEffect(() => {
    getReminderPermission()
      .then(setPermission)
      .catch(() => setPermission(null));
  }, []);

  const update = useCallback(
    async (kind: ReminderKind, next: ReminderSetting) => {
      if (next.enabled) {
        const result = await requestReminderPermission().catch(() => 'denied' as const);
        setPermission(result);
        if (result !== 'granted') {
          showToast('Permita as notificações do VERBUM para receber lembretes');
          return;
        }
      }
      try {
        await applyReminder(kind, next);
        await setReminder(kind, next);
        if (next.enabled) {
          showToast(`Lembrete diário às ${formatReminderTime(next)}`);
        }
      } catch {
        showToast('Não foi possível ajustar o lembrete. Tente novamente.');
      }
    },
    [setReminder, showToast],
  );

  const anyEnabled = REMINDER_KINDS.some((k) => reminders[k].enabled);
  const blocked = permission === 'blocked' || (anyEnabled && permission === 'denied');

  return (
    <View>
      <SectionHeader title="Notificações" />
      <Card style={{ gap: spacing.md }}>
        {(['devotional', 'reading'] as const).map((kind, index) => {
          const setting = reminders[kind];
          const label = REMINDER_COPY[kind].label;
          return (
            <View key={kind} style={{ gap: spacing.md }}>
              {index > 0 ? <Divider /> : null}
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{label}</AppText>
                  <AppText variant="footnote" color="textSecondary">
                    {setting.enabled
                      ? `Todos os dias às ${formatReminderTime(setting)}`
                      : 'Desligado'}
                  </AppText>
                </View>
                <ThemedSwitch
                  accessibilityLabel={`Lembrete: ${label}`}
                  value={setting.enabled}
                  onValueChange={(enabled) => void update(kind, { ...setting, enabled })}
                />
              </View>
              {setting.enabled ? (
                <FilterChips
                  accessibilityLabel={`Horário do lembrete: ${label}`}
                  options={TIME_OPTIONS}
                  value={formatReminderTime(setting)}
                  onChange={(value) => {
                    const [hour, minute] = value.split(':').map(Number) as [number, number];
                    void update(kind, { ...setting, hour, minute });
                  }}
                />
              ) : null}
            </View>
          );
        })}
        <AppText variant="footnote" color="textSecondary">
          Os lembretes ficam neste aparelho e chegam uma vez por dia. Nada é enviado pela internet.
        </AppText>
        {blocked ? (
          <View style={{ gap: spacing.xs }}>
            <AppText variant="footnote" color="danger" accessibilityLiveRegion="polite">
              As notificações do VERBUM estão desativadas no aparelho.
            </AppText>
            <TextButton
              label="Abrir ajustes do aparelho"
              onPress={() => void Linking.openSettings()}
            />
          </View>
        ) : null}
      </Card>
    </View>
  );
}

function ThemedSwitch(props: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
}) {
  const { colors } = useTheme();
  return (
    <Switch
      {...props}
      trackColor={{ false: colors.segmentedTrack, true: colors.brand }}
      thumbColor={colors.surface}
      ios_backgroundColor={colors.segmentedTrack}
    />
  );
}

function AccountSection() {
  const router = useRouter();
  const { spacing } = useTheme();
  const status = useAuthStore((s) => s.status);
  const account = useAuthStore((s) => s.account);
  const displayName = usePreferencesStore((s) => s.displayName);
  const confirmSignOut = useSignOutConfirm();
  const isAccount = status === 'signedIn' || status === 'expired';
  const name =
    displayName ||
    (status === 'signedIn' ? account?.name : null) ||
    (isAccount ? 'Sua conta' : 'Visitante');

  return (
    <View>
      <SectionHeader title="Conta" />
      <ListGroup>
        <View
          style={[styles.row, { padding: spacing.lg - 1, gap: spacing.md }]}
          accessible
          accessibilityLabel={
            status === 'signedIn' && account
              ? `${name}, ${account.email ?? ''}, ${PROVIDER_LABEL[account.provider]}`
              : `${name}, usando sem conta`
          }
        >
          <Avatar
            name={displayName || (status === 'signedIn' ? (account?.name ?? '') : '')}
            size={44}
          />
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{name}</AppText>
            {status === 'signedIn' && account ? (
              <>
                {account.email ? (
                  <AppText variant="footnote" color="textSecondary">
                    {account.email}
                  </AppText>
                ) : null}
                <AppText variant="footnote" color="textSecondary">
                  {PROVIDER_LABEL[account.provider]} conectada
                </AppText>
              </>
            ) : (
              <AppText variant="footnote" color="textSecondary">
                {status === 'expired' ? 'Sessão encerrada' : 'Usando sem conta'}
              </AppText>
            )}
          </View>
        </View>
        {status === 'signedIn' ? (
          <ListItem icon={LogOut} title="Sair da conta" onPress={confirmSignOut} />
        ) : status === 'expired' ? (
          <ListItem icon={LogIn} title="Entrar novamente" onPress={() => router.push('/entrar')} />
        ) : (
          <ListItem
            icon={UserRound}
            title="Entrar ou criar conta"
            subtitle="Opcional"
            onPress={() => router.push('/entrar')}
          />
        )}
      </ListGroup>
    </View>
  );
}

function AboutSection() {
  const { spacing } = useTheme();
  const version = Constants.expoConfig?.version ?? '0.1.0';
  return (
    <View>
      <SectionHeader title="Sobre o VERBUM" />
      <Card style={{ gap: spacing.sm }}>
        <AppText variant="bodyStrong">{`VERBUM ${version}`}</AppText>
        <AppText variant="footnote" color="textSecondary">
          Gratuito e sem anúncios, para aproximar as pessoas da Palavra de Deus.
        </AppText>
        <Divider />
        <AppText variant="footnote" color="textSecondary">
          {`Texto bíblico: Bíblia Livre (BLIVRE), 2018 · banco ${BIBLE_DB_BUILD_ID}`}
        </AppText>
        <AppText variant="footnote" color="textSecondary">
          Fonte Source Serif 4 (SIL Open Font License 1.1) · Ícones Lucide (licença ISC)
        </AppText>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, gap: 2 },
});
