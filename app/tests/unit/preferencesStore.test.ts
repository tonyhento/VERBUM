import type { SettingsRepository } from '@/repositories/settingsRepository';
import { DEFAULT_PREFERENCES, usePreferencesStore } from '@/state/preferencesStore';

function fakeRepository(initial: Record<string, string> = {}) {
  const data = { ...initial };
  const repository: SettingsRepository = {
    getAll: jest.fn(async () => ({ ...data })),
    set: jest.fn(async (key: string, value: string) => {
      data[key] = value;
    }),
  };
  return { repository, data };
}

beforeEach(() => {
  usePreferencesStore.setState({ ...DEFAULT_PREFERENCES, hydrated: false, repository: null });
});

describe('preferências', () => {
  it('começa no tema claro e com fonte 22', () => {
    const state = usePreferencesStore.getState();
    expect(state.themePreference).toBe('light');
    expect(state.readerFontSize).toBe(22);
  });

  it('carrega do banco e ignora valores inválidos', async () => {
    const { repository } = fakeRepository({
      displayName: 'Hentony',
      themePreference: 'roxo',
      readerFontSize: '99',
    });
    await usePreferencesStore.getState().hydrate(repository);
    const state = usePreferencesStore.getState();
    expect(state.hydrated).toBe(true);
    expect(state.displayName).toBe('Hentony');
    expect(state.themePreference).toBe('light');
    expect(state.readerFontSize).toBe(32);
  });

  it('persiste alterações respeitando os limites', async () => {
    const { repository, data } = fakeRepository();
    await usePreferencesStore.getState().hydrate(repository);
    await usePreferencesStore
      .getState()
      .setDisplayName('  Um nome com mais de trinta caracteres aqui  ');
    await usePreferencesStore.getState().setReaderFontSize(10);
    await usePreferencesStore.getState().setThemePreference('system');
    expect(data.displayName).toHaveLength(30);
    expect(data.readerFontSize).toBe('18');
    expect(data.themePreference).toBe('system');
  });
});
