import { create } from 'zustand';

import type { SettingsRepository } from '@/repositories/settingsRepository';
import { readerFontSize, type ThemePreference } from '@/theme';
import type { Preferences } from '@/types/settings';

/** Tema claro por padrão: interface prioritariamente clara; o escuro é proposta (D-010). */
export const DEFAULT_PREFERENCES: Preferences = {
  displayName: '',
  themePreference: 'light',
  readerFontSize: readerFontSize.default,
};

const DISPLAY_NAME_LIMIT = 30;

interface PreferencesState extends Preferences {
  hydrated: boolean;
  repository: SettingsRepository | null;
  hydrate: (repository: SettingsRepository) => Promise<void>;
  setDisplayName: (name: string) => Promise<void>;
  setThemePreference: (preference: ThemePreference) => Promise<void>;
  setReaderFontSize: (size: number) => Promise<void>;
}

function parseTheme(value: string | undefined): ThemePreference {
  return value === 'dark' || value === 'system' || value === 'light'
    ? value
    : DEFAULT_PREFERENCES.themePreference;
}

function clampFontSize(value: number): number {
  if (!Number.isFinite(value)) return readerFontSize.default;
  return Math.min(readerFontSize.max, Math.max(readerFontSize.min, Math.round(value)));
}

/**
 * Preferências do usuário. O banco local é a fonte da verdade; este store é
 * o espelho em memória usado pelas telas.
 */
export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  ...DEFAULT_PREFERENCES,
  hydrated: false,
  repository: null,

  async hydrate(repository) {
    const stored = await repository.getAll();
    set({
      repository,
      hydrated: true,
      displayName: (stored.displayName ?? '').slice(0, DISPLAY_NAME_LIMIT),
      themePreference: parseTheme(stored.themePreference),
      readerFontSize: stored.readerFontSize
        ? clampFontSize(Number(stored.readerFontSize))
        : readerFontSize.default,
    });
  },

  async setDisplayName(name) {
    const displayName = name.trim().slice(0, DISPLAY_NAME_LIMIT);
    set({ displayName });
    await get().repository?.set('displayName', displayName);
  },

  async setThemePreference(themePreference) {
    set({ themePreference });
    await get().repository?.set('themePreference', themePreference);
  },

  async setReaderFontSize(size) {
    const value = clampFontSize(size);
    set({ readerFontSize: value });
    await get().repository?.set('readerFontSize', String(value));
  },
}));
