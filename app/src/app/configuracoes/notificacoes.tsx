import { BookOpen, Sunrise, type LucideIcon } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Switch, View } from 'react-native';

import { AppText, FilterChips, ListItem, Screen, TextButton } from '@/components';
import {
  formatReminderTime,
  REMINDER_COPY,
  REMINDER_KINDS,
  REMINDER_TIMES,
  type ReminderKind,
  type ReminderSetting,
} from '@/features/reminders/reminders';
import { SettingsGroup } from '@/features/settings/SettingsGroup';
import {
  applyReminder,
  getReminderPermission,
  requestReminderPermission,
  type ReminderPermission,
} from '@/services/reminders';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useToastStore } from '@/state/toastStore';
import { useTheme } from '@/theme';

const TIME_OPTIONS = REMINDER_TIMES.map((t) => ({
  value: formatReminderTime(t),
  label: formatReminderTime(t),
}));

const ICON: Record<ReminderKind, LucideIcon> = { devotional: Sunrise, reading: BookOpen };

/**
 * Notificações (D-067): lembretes locais de devocional e de leitura, um por
 * dia, agendados no próprio aparelho. A permissão só é pedida ao ligar.
 */
export default function NotificationsScreen() {
  const { colors, layout, spacing } = useTheme();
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
        if (next.enabled) showToast(`Lembrete diário às ${formatReminderTime(next)}`);
      } catch {
        showToast('Não foi possível ajustar o lembrete. Tente novamente.');
      }
    },
    [setReminder, showToast],
  );

  const anyEnabled = REMINDER_KINDS.some((k) => reminders[k].enabled);
  const blocked = permission === 'blocked' || (anyEnabled && permission === 'denied');

  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={{ gap: spacing.xl }}>
        {(['devotional', 'reading'] as const).map((kind) => {
          const setting = reminders[kind];
          const label = REMINDER_COPY[kind].label;
          return (
            <SettingsGroup key={kind} title={label}>
              <ListItem
                icon={ICON[kind]}
                title="Lembrete diário"
                subtitle={
                  setting.enabled ? `Todos os dias às ${formatReminderTime(setting)}` : 'Desligado'
                }
                trailing={
                  <Switch
                    accessibilityLabel={`Lembrete: ${label}`}
                    value={setting.enabled}
                    onValueChange={(enabled) => void update(kind, { ...setting, enabled })}
                    trackColor={{ false: colors.segmentedTrack, true: colors.brand }}
                    thumbColor={colors.surface}
                    ios_backgroundColor={colors.segmentedTrack}
                  />
                }
              />
              {setting.enabled ? (
                <View
                  style={{
                    paddingHorizontal: layout.screenPadding - 3,
                    paddingVertical: spacing.md,
                    gap: spacing.sm,
                  }}
                >
                  <AppText variant="eyebrow" color="textSecondary">
                    Horário
                  </AppText>
                  <FilterChips
                    accessibilityLabel={`Horário do lembrete: ${label}`}
                    options={TIME_OPTIONS}
                    value={formatReminderTime(setting)}
                    onChange={(value) => {
                      const [hour, minute] = value.split(':').map(Number) as [number, number];
                      void update(kind, { ...setting, hour, minute });
                    }}
                  />
                </View>
              ) : null}
            </SettingsGroup>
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
      </View>
    </Screen>
  );
}
