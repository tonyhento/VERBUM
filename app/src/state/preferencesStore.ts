import { create } from 'zustand';

import { GUEST_OWNER_ID } from '@/repositories/ownerRepository';
import type {
  OwnerSettingsRepository,
  SettingsRepository,
} from '@/repositories/settingsRepository';
import { readerFontSize, type ThemePreference } from '@/theme';
import type { Preferences } from '@/types/settings';

/** Tema claro por padrão: interface prioritariamente clara; o escuro é proposta (D-010). */
export const DEFAULT_PREFERENCES: Preferences = {
  displayName: '',
  themePreference: 'light',
  readerFontSize: readerFontSize.default,
};

const DISPLAY_NAME_LIMIT = 30;

interface PreferencesRepositories {
  /** Configurações do aparelho: tema. */
  device: SettingsRepository;
  /** Preferências da identidade ativa: nome e tamanho da fonte. */
  owner: OwnerSettingsRepository;
}

interface PreferencesState extends Preferences {
  hydrated: boolean;
  ownerId: string;
  repositories: PreferencesRepositories | null;
  hydrate: (repositories: PreferencesRepositories) => Promise<void>;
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
 * Preferências do usuário. O SQLite é a fonte da verdade; este store é só o
 * espelho em memória usado pelas telas (nunca substitui o banco).
 */
export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  ...DEFAULT_PREFERENCES,
  hydrated: false,
  ownerId: GUEST_OWNER_ID,
  repositories: null,

  async hydrate(repositories) {
    const [device, owner] = await Promise.all([
      repositories.device.getAll(),
      repositories.owner.getAll(),
    ]);
    set({
      repositories,
      hydrated: true,
      ownerId: repositories.owner.ownerId,
      displayName: (owner.displayName ?? '').slice(0, DISPLAY_NAME_LIMIT),
      themePreference: parseTheme(device.themePreference),
      readerFontSize: owner.readerFontSize
        ? clampFontSize(Number(owner.readerFontSize))
        : readerFontSize.default,
    });
  },

  async setDisplayName(name) {
    const displayName = name.trim().slice(0, DISPLAY_NAME_LIMIT);
    set({ displayName });
    await get().repositories?.owner.set('displayName', displayName);
  },

  async setThemePreference(themePreference) {
    set({ themePreference });
    await get().repositories?.device.set('themePreference', themePreference);
  },

  async setReaderFontSize(size) {
    const value = clampFontSize(size);
    set({ readerFontSize: value });
    await get().repositories?.owner.set('readerFontSize', String(value));
  },
}));
