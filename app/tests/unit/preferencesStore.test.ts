import type {
  OwnerSettingsRepository,
  SettingsRepository,
} from '@/repositories/settingsRepository';
import { DEFAULT_PREFERENCES, usePreferencesStore } from '@/state/preferencesStore';

function fakeStore(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getAll: jest.fn(async () => ({ ...data })),
    set: jest.fn(async (key: string, value: string) => {
      data[key] = value;
    }),
  };
}

function repositories(device: Record<string, string> = {}, owner: Record<string, string> = {}) {
  const d = fakeStore(device);
  const o = fakeStore(owner);
  return {
    device: d,
    owner: o,
    repos: {
      device: d as SettingsRepository,
      owner: { ...o, ownerId: 'guest' } as OwnerSettingsRepository,
    },
  };
}

beforeEach(() => {
  usePreferencesStore.setState({
    ...DEFAULT_PREFERENCES,
    hydrated: false,
    ownerId: 'guest',
    repositories: null,
  });
});

describe('preferências', () => {
  it('começa no tema claro e com fonte 22', () => {
    const state = usePreferencesStore.getState();
    expect(state.themePreference).toBe('light');
    expect(state.readerFontSize).toBe(22);
  });

  it('carrega tema do aparelho e nome/fonte da identidade, ignorando valores inválidos', async () => {
    const { repos } = repositories(
      { themePreference: 'roxo' },
      { displayName: 'Hentony', readerFontSize: '99' },
    );
    await usePreferencesStore.getState().hydrate(repos);
    const state = usePreferencesStore.getState();
    expect(state.hydrated).toBe(true);
    expect(state.ownerId).toBe('guest');
    expect(state.displayName).toBe('Hentony');
    expect(state.themePreference).toBe('light');
    expect(state.readerFontSize).toBe(32);
  });

  it('grava cada preferência no repositório certo, respeitando limites', async () => {
    const { repos, device, owner } = repositories();
    await usePreferencesStore.getState().hydrate(repos);
    await usePreferencesStore
      .getState()
      .setDisplayName('  Um nome com mais de trinta caracteres aqui  ');
    await usePreferencesStore.getState().setReaderFontSize(10);
    await usePreferencesStore.getState().setThemePreference('system');
    expect(owner.data.displayName).toHaveLength(30);
    expect(owner.data.readerFontSize).toBe('18');
    expect(device.data.themePreference).toBe('system');
    expect(device.data.displayName).toBeUndefined();
  });

  it('guarda tema e lembretes no aparelho e os recupera ao abrir de novo', async () => {
    const { repos, device } = repositories();
    await usePreferencesStore.getState().hydrate(repos);
    await usePreferencesStore.getState().setThemePreference('dark');
    await usePreferencesStore
      .getState()
      .setReminder('devotional', { enabled: true, hour: 7, minute: 0 });
    expect(device.data).toMatchObject({ themePreference: 'dark', reminderDevotional: 'on|07:00' });

    // "fechar e abrir": novo hydrate a partir do que ficou salvo
    usePreferencesStore.setState({ ...DEFAULT_PREFERENCES, hydrated: false });
    await usePreferencesStore.getState().hydrate(repos);
    const state = usePreferencesStore.getState();
    expect(state.themePreference).toBe('dark');
    expect(state.reminders.devotional).toEqual({ enabled: true, hour: 7, minute: 0 });
    expect(state.reminders.reading.enabled).toBe(false);
  });
});
