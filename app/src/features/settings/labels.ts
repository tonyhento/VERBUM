import type { ReminderKind, ReminderSetting } from '@/features/reminders/reminders';
import type { ReaderFontFamily, ReaderLineHeight, ThemePreference } from '@/theme';

/** Rótulos curtos mostrados à direita das linhas das Configurações. */
export const THEME_LABEL: Record<ThemePreference, string> = {
  light: 'Claro',
  dark: 'Escuro',
  system: 'Automático',
};

export const FONT_LABEL: Record<ReaderFontFamily, string> = {
  serif: 'Serifada',
  sans: 'Sem serifa',
};

export const LINE_HEIGHT_LABEL: Record<ReaderLineHeight, string> = {
  compact: 'Compacto',
  regular: 'Padrão',
  relaxed: 'Amplo',
};

export function remindersSummary(reminders: Record<ReminderKind, ReminderSetting>): string {
  const active = Object.values(reminders).filter((r) => r.enabled).length;
  if (active === 0) return 'Desligadas';
  return active === 1 ? '1 ativa' : `${active} ativas`;
}

/** Rotas das Configurações (D-067). */
export const settingsRoutes = {
  home: '/configuracoes',
  appearance: '/configuracoes/aparencia',
  reading: '/configuracoes/leitura',
  notifications: '/configuracoes/notificacoes',
  about: '/configuracoes/sobre',
} as const;
