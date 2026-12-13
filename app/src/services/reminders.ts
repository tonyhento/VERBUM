import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getExactAlarmPermissionsAsync,
  getPermissionsAsync,
  requestExactAlarmPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  SchedulableTriggerInputTypes,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

import {
  REMINDER_COPY,
  REMINDER_KINDS,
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
  if (current === 'granted') await ensureExactAlarms();
  if (current !== 'denied') return current;
  const asked = await requestPermissionsAsync();
  if (asked.granted) {
    await ensureExactAlarms();
    return 'granted';
  }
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

/**
 * Alarme exato (Android 12+). Sem ele o Android pode atrasar o lembrete ou, em
 * celulares com economia de bateria agressiva (Xiaomi, Realme…), nem entregar.
 * Se ainda não foi permitido, abre a tela "Alarmes e lembretes" do sistema uma vez.
 */
export async function ensureExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const current = await getExactAlarmPermissionsAsync();
    if (current.granted) return true;
    const asked = await requestExactAlarmPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

/** Alarme exato já permitido? Não abre nada. */
export async function hasExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await getExactAlarmPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Lembrete de teste em 10 segundos, para conferir se o aparelho entrega. */
export async function sendTestReminder(): Promise<void> {
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(REMINDER_CHANNEL, {
      name: 'Lembretes',
      importance: AndroidImportance.DEFAULT,
    });
  }
  await scheduleNotificationAsync({
    identifier: 'verbum-reminder-test',
    content: {
      title: 'Lembrete de teste',
      body: 'Os lembretes do VERBUM estão chegando neste aparelho.',
    },
    trigger: {
      type: SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 10,
      channelId: REMINDER_CHANNEL,
    },
  });
}

/**
 * Reagenda os lembretes ligados ao abrir o app. Alguns aparelhos apagam os
 * agendamentos ao reiniciar ou ao "limpar" os apps; reagendar é seguro (o mesmo
 * identificador substitui o anterior).
 */
export async function reapplyReminders(
  reminders: Record<ReminderKind, ReminderSetting>,
): Promise<void> {
  const enabled = REMINDER_KINDS.filter((k) => reminders[k].enabled);
  if (enabled.length === 0) return;
  if ((await getReminderPermission()) !== 'granted') return;
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(REMINDER_CHANNEL, {
      name: 'Lembretes',
      importance: AndroidImportance.DEFAULT,
    });
  }
  for (const kind of enabled) await applyReminder(kind, reminders[kind]);
}
