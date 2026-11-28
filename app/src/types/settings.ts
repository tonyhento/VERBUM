import type { ThemePreference } from '@/theme';

/** Preferências locais persistidas na tabela `settings` do banco do usuário. */
export interface Preferences {
  displayName: string;
  themePreference: ThemePreference;
  readerFontSize: number;
}
