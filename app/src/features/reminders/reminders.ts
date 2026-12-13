/**
 * Lembretes locais (D-067): leitura bíblica e devocional, um por dia, no
 * horário escolhido. Ficam no aparelho (tabela `settings`) e são agendados no
 * próprio sistema; nada passa pelo servidor.
 */
export type ReminderKind = 'reading' | 'devotional';

export interface ReminderSetting {
  enabled: boolean;
  hour: number;
  minute: number;
}

export const REMINDER_KINDS: readonly ReminderKind[] = ['reading', 'devotional'];

export const REMINDER_DEFAULTS: Record<ReminderKind, ReminderSetting> = {
  devotional: { enabled: false, hour: 7, minute: 0 },
  reading: { enabled: false, hour: 20, minute: 0 },
};

/** Chave na tabela `settings` (preferência do aparelho, como o tema). */
export const REMINDER_SETTING_KEY: Record<ReminderKind, string> = {
  reading: 'reminderReading',
  devotional: 'reminderDevotional',
};

/** Textos curtos e sem cobrança (princípio 9: constância sem culpa). */
export const REMINDER_COPY: Record<ReminderKind, { label: string; title: string; body: string }> = {
  devotional: {
    label: 'Devocional do dia',
    title: 'Devocional de hoje',
    body: 'O devocional do dia já está disponível no VERBUM.',
  },
  reading: {
    label: 'Leitura bíblica',
    title: 'Leitura da Bíblia',
    body: 'Um momento com a Palavra hoje.',
  },
};

/** Passo do ajuste de horário: qualquer horário do dia, de 15 em 15 minutos. */
export const REMINDER_STEP_MINUTES = 15;

/** Avança ou volta o horário em passos de 15 minutos, dando a volta no dia (23:45 → 00:00). */
export function stepReminderTime(
  time: { hour: number; minute: number },
  steps: number,
): { hour: number; minute: number } {
  const day = 24 * 60;
  const total =
    (((time.hour * 60 + time.minute + steps * REMINDER_STEP_MINUTES) % day) + day) % day;
  return { hour: Math.floor(total / 60), minute: total % 60 };
}

export function formatReminderTime({ hour, minute }: { hour: number; minute: number }): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** Formato salvo: `on|07:00` ou `off|07:00`. */
export function serializeReminder(setting: ReminderSetting): string {
  return `${setting.enabled ? 'on' : 'off'}|${formatReminderTime(setting)}`;
}

export function parseReminder(value: string | undefined, kind: ReminderKind): ReminderSetting {
  const fallback = REMINDER_DEFAULTS[kind];
  const match = value?.match(/^(on|off)\|(\d{2}):(\d{2})$/);
  if (!match) return fallback;
  const hour = Number(match[2]);
  const minute = Number(match[3]);
  if (hour > 23 || minute > 59) return fallback;
  return { enabled: match[1] === 'on', hour, minute };
}
