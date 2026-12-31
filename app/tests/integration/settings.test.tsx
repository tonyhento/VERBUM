import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mockDir = mkdtempSync(join(tmpdir(), 'verbum-settings-'));
jest.mock('expo-sqlite', () => jest.requireActual('../helpers/appHarness').mockExpoSqlite(mockDir));

/* eslint-disable import/first */
import * as Notifications from 'expo-notifications';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { usePreferencesStore } from '@/state/preferencesStore';
import { darkColors, lightColors } from '@/theme';

import { appDir } from '../helpers/appHarness';
import { openNodeDatabase } from '../helpers/nodeSqlite';
import { until } from '../helpers/until';
/* eslint-enable import/first */

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));

const scheduled = (Notifications as unknown as { __scheduled: Map<string, unknown> }).__scheduled;

async function setting(key: string): Promise<string | null> {
  const db = openNodeDatabase(join(mockDir, 'verbum-user.db'));
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key],
  );
  await db.closeAsync();
  return row?.value ?? null;
}

const rendered = () => JSON.stringify(screen.toJSON());

describe('Configurações (D-067)', () => {
  it('organiza em cartão da pessoa e grupos Conta, Preferências e Sobre, com o valor atual', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/configuracoes' });
    for (const title of ['Conta', 'Preferências', 'Sobre']) {
      expect(await screen.findByRole('header', { name: title })).toBeTruthy();
    }
    expect(screen.getByLabelText('Visitante, Usando sem conta')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Entrar ou criar conta, Opcional' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Aparência, Claro' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Leitura, Serifada · 22' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Notificações, Desligadas' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Sobre o VERBUM, \d+\.\d+\.\d+$/ })).toBeTruthy();
    expect(rendered()).toContain(lightColors.background);

    await fireEvent.press(screen.getByRole('button', { name: /^Sobre o VERBUM/ }));
    await waitFor(() => expect(router.getPathname()).toBe('/configuracoes/sobre'));
    expect(await screen.findByText(/^Bíblia Livre \(BLIVRE\).*CC BY 3\.0 BR/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Política de privacidade' })).toBeTruthy();
  });

  it('Aparência: troca para o escuro na hora, salva no aparelho e volta ao claro', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/configuracoes' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Aparência, Claro' }));
    await waitFor(() => expect(router.getPathname()).toBe('/configuracoes/aparencia'));
    expect(await screen.findByRole('radio', { name: /^Claro/, selected: true })).toBeTruthy();

    await fireEvent.press(screen.getByRole('radio', { name: /^Escuro/ }));
    await waitFor(() => expect(rendered()).toContain(darkColors.background));
    expect(rendered()).not.toContain(lightColors.background);
    expect(
      await until(
        () => setting('themePreference'),
        (v) => v === 'dark',
      ),
    ).toBe('dark');

    await fireEvent.press(screen.getByRole('radio', { name: /^Automático/ }));
    expect(await screen.findByText(/Agora o aparelho está no tema/)).toBeTruthy();
    expect(
      await until(
        () => setting('themePreference'),
        (v) => v === 'system',
      ),
    ).toBe('system');

    await fireEvent.press(screen.getByRole('radio', { name: /^Claro/ }));
    await waitFor(() => expect(rendered()).toContain(lightColors.background));
    expect(usePreferencesStore.getState().themePreference).toBe('light');
  });

  it('Leitura: prévia real de Salmos 119:105 e os mesmos ajustes do leitor', async () => {
    await renderRouter(appDir, { initialUrl: '/configuracoes/leitura' });
    expect(await screen.findByText(/^Tua palavra é lâmpada para meus pés/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Sem serifa' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar texto' }));
    expect(screen.getByLabelText('Tamanho 24')).toBeTruthy();
    expect(usePreferencesStore.getState().readerFontFamily).toBe('sans');
  });

  it('Notificações: liga, escolhe o horário de 15 em 15 minutos, "Pronto" fecha e desliga', async () => {
    scheduled.clear();
    await renderRouter(appDir, { initialUrl: '/configuracoes/notificacoes' });
    expect(await screen.findByRole('header', { name: 'Lembretes diários' })).toBeTruthy();
    const toggle = await screen.findByRole('switch', { name: 'Lembrete: Devocional do dia' });
    await fireEvent(toggle, 'valueChange', true);
    // Ao ligar: já agenda no horário atual e abre o ajuste.
    expect(await screen.findByLabelText('Horário 07:00')).toBeTruthy();
    expect(scheduled.has('verbum-reminder-devotional')).toBe(true);
    expect(
      await until(
        () => setting('reminderDevotional'),
        (v) => v === 'on|07:00',
      ),
    ).toBe('on|07:00');

    await fireEvent.press(screen.getByRole('button', { name: '15 minutos depois' }));
    await fireEvent.press(screen.getByRole('button', { name: '15 minutos depois' }));
    expect(screen.getByLabelText('Horário 07:30')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '15 minutos antes' }));
    expect(screen.getByLabelText('Horário 07:15')).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Pronto, lembrete de Devocional do dia às 07:15' }),
    );
    await waitFor(() => expect(screen.queryByLabelText('Horário 07:15')).toBeNull());
    expect(scheduled.get('verbum-reminder-devotional')).toMatchObject({
      trigger: { hour: 7, minute: 15 },
    });
    expect(
      await until(
        () => setting('reminderDevotional'),
        (v) => v === 'on|07:15',
      ),
    ).toBe('on|07:15');

    // Tocar no horário reabre o ajuste.
    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Todos os dias às 07:15. Alterar horário de Devocional do dia',
      }),
    );
    expect(await screen.findByLabelText('Horário 07:15')).toBeTruthy();

    await fireEvent(
      screen.getByRole('switch', { name: 'Lembrete: Devocional do dia' }),
      'valueChange',
      false,
    );
    await waitFor(() => expect(scheduled.has('verbum-reminder-devotional')).toBe(false));
    expect(screen.queryByLabelText('Horário 07:15')).toBeNull();
    expect(
      await until(
        () => setting('reminderDevotional'),
        (v) => v === 'off|07:15',
      ),
    ).toBe('off|07:15');
  });
});
