import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  SchedulableTriggerInputTypes,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

import {
  REMINDER_COPY,
  type ReminderKind,
  type ReminderSetting,
} from '@/features/reminders/reminders';

/** Canal do Android para os lembretes (aparece nos ajustes de notificação do app). */
export const REMINDER_CHANNEL = 'lembretes';

const identifier = (kind: ReminderKind) => `verbum-reminder-${kind}`;

let handlerSet = false;

/** Mostra o lembrete mesmo com o app aberto. Chamado uma vez na abertura. */
export function configureReminderHandler(): void {
  if (handlerSet) return;
  handlerSet = true;
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export type ReminderPermission = 'granted' | 'denied' | 'blocked';

/** Já pode notificar? Não pergunta nada ao usuário. */
export async function getReminderPermission(): Promise<ReminderPermission> {
  const current = await getPermissionsAsync();
  if (current.granted) return 'granted';
  return current.canAskAgain ? 'denied' : 'blocked';
}

/**
 * Pede a permissão só quando o usuário liga um lembrete. `blocked` significa que
 * o sistema não vai perguntar de novo: só pelos ajustes do aparelho.
 */
export async function requestReminderPermission(): Promise<ReminderPermission> {
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(REMINDER_CHANNEL, {
      name: 'Lembretes',
      importance: AndroidImportance.DEFAULT,
    });
  }
  const current = await getReminderPermission();
  if (current !== 'denied') return current;
  const asked = await requestPermissionsAsync();
  if (asked.granted) return 'granted';
  return asked.canAskAgain ? 'denied' : 'blocked';
}

/** Agenda (ou cancela) o lembrete diário. Substitui o agendamento anterior do mesmo tipo. */
export async function applyReminder(kind: ReminderKind, setting: ReminderSetting): Promise<void> {
  await cancelScheduledNotificationAsync(identifier(kind)).catch(() => undefined);
  if (!setting.enabled) return;
  const copy = REMINDER_COPY[kind];
  await scheduleNotificationAsync({
    identifier: identifier(kind),
    content: { title: copy.title, body: copy.body, data: { kind } },
    trigger: {
      type: SchedulableTriggerInputTypes.DAILY,
      hour: setting.hour,
      minute: setting.minute,
      channelId: REMINDER_CHANNEL,
    },
  });
}
