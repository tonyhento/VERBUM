import * as Notifications from 'expo-notifications';

import {
  formatReminderTime,
  parseReminder,
  REMINDER_DEFAULTS,
  serializeReminder,
} from '@/features/reminders/reminders';
import { applyReminder, requestReminderPermission } from '@/services/reminders';

const mock = Notifications as unknown as {
  __scheduled: Map<string, { content: { title: string }; trigger: Record<string, unknown> }>;
  __permission: { granted: boolean; canAskAgain: boolean };
};

describe('lembretes (D-067)', () => {
  beforeEach(() => {
    mock.__scheduled.clear();
    mock.__permission.granted = true;
    mock.__permission.canAskAgain = true;
  });

  it('salva e lê o formato do aparelho, com valores padrão desligados', () => {
    expect(REMINDER_DEFAULTS.reading.enabled).toBe(false);
    expect(REMINDER_DEFAULTS.devotional.enabled).toBe(false);
    const value = serializeReminder({ enabled: true, hour: 7, minute: 30 });
    expect(value).toBe('on|07:30');
    expect(parseReminder(value, 'devotional')).toEqual({ enabled: true, hour: 7, minute: 30 });
    expect(parseReminder('lixo', 'reading')).toEqual(REMINDER_DEFAULTS.reading);
    expect(parseReminder('on|25:00', 'reading')).toEqual(REMINDER_DEFAULTS.reading);
    expect(formatReminderTime({ hour: 6, minute: 0 })).toBe('06:00');
  });

  it('agenda um lembrete diário por tipo e cancela ao desligar', async () => {
    await applyReminder('reading', { enabled: true, hour: 20, minute: 0 });
    await applyReminder('reading', { enabled: true, hour: 21, minute: 0 });
    expect(mock.__scheduled.size).toBe(1);
    const request = mock.__scheduled.get('verbum-reminder-reading')!;
    expect(request.trigger).toMatchObject({ type: 'daily', hour: 21, minute: 0 });
    expect(request.content.title).toBe('Leitura da Bíblia');

    await applyReminder('devotional', { enabled: true, hour: 7, minute: 0 });
    expect(mock.__scheduled.size).toBe(2);
    await applyReminder('reading', { enabled: false, hour: 21, minute: 0 });
    expect([...mock.__scheduled.keys()]).toEqual(['verbum-reminder-devotional']);
  });

  it('distingue permissão negada de bloqueada', async () => {
    expect(await requestReminderPermission()).toBe('granted');
    mock.__permission.granted = false;
    expect(await requestReminderPermission()).toBe('denied');
    mock.__permission.canAskAgain = false;
    expect(await requestReminderPermission()).toBe('blocked');
  });
});
