import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mockDir = mkdtempSync(join(tmpdir(), 'verbum-account-ui-'));
jest.mock('expo-sqlite', () => jest.requireActual('../helpers/appHarness').mockExpoSqlite(mockDir));

/* eslint-disable import/first */
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

import { useAuthStore } from '@/state/authStore';

import { appDir } from '../helpers/appHarness';
/* eslint-enable import/first */

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));

/** Espera a sessão terminar de iniciar (sem Supabase no teste: visitante). */
async function ready() {
  await waitFor(() => expect(useAuthStore.getState().status).not.toBe('starting'));
}

function captureAlert() {
  const box: { title?: string | null; message?: string | null; buttons: AlertButton[] } = { buttons: [] };
  const spy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
    box.title = title;
    box.message = message;
    box.buttons = buttons ?? [];
  });
  const press = async (text: string) => {
    const b = box.buttons.find((x) => x.text === text);
    await act(async () => {
      await b?.onPress?.();
    });
  };
  return { box, spy, press };
}

describe('conta (Etapa 6.2)', () => {
  it('visitante por padrão: perfil sem conta e convite opcional', async () => {
    await renderRouter(appDir, { initialUrl: '/perfil' });
    await ready();
    expect(useAuthStore.getState()).toMatchObject({ status: 'guest', cloudAvailable: false });
    expect(await screen.findByText('Usando sem conta')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Entrar ou criar conta, Opcional' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Sair da conta' })).toBeNull();
  });

  it('com a nuvem disponível: Google e e-mail aparecem como "em breve", sem simular login', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/perfil' });
    await ready();
    await act(async () => useAuthStore.getState().set({ cloudAvailable: true }));
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Entrar ou criar conta, Opcional' }),
    );
    await waitFor(() => expect(router.getPathname()).toBe('/entrar'));
    const google = await screen.findByRole('button', { name: 'Continuar com Google, em breve' });
    const email = screen.getByRole('button', { name: 'Continuar com e-mail, em breve' });
    expect(google.props.accessibilityState).toMatchObject({ disabled: true });
    expect(email.props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByText('Preservar seus registros pessoais')).toBeTruthy();
    expect(screen.getByText('Recuperar seus dados em outro aparelho')).toBeTruthy();
    expect(screen.getByText('Sincronizar sua caminhada')).toBeTruthy();
    expect(screen.getByText(/A conta é opcional/)).toBeTruthy();
    expect(screen.queryByText(/Apple/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar sem conta' }));
    await waitFor(() => expect(router.getPathname()).toBe('/perfil'));
  });

  it('conta conectada: e-mail e tipo de conta no perfil; sair pede confirmação', async () => {
    await renderRouter(appDir, { initialUrl: '/perfil' });
    await ready();
    const signOut = jest.fn(async () => {
      useAuthStore.getState().set({ status: 'guest', account: null });
      return { revokedOnServer: true };
    });
    await act(async () =>
      useAuthStore.getState().set({
        status: 'signedIn',
        cloudAvailable: true,
        account: { userId: 'u1', email: 'ana@example.test', provider: 'google' },
        signOut,
      }),
    );
    expect(await screen.findByText('ana@example.test')).toBeTruthy();
    expect(screen.getByText('Conta Google')).toBeTruthy();

    const alert = captureAlert();
    await fireEvent.press(screen.getByRole('button', { name: 'Sair da conta' }));
    expect(alert.box.title).toBe('Sair da conta neste aparelho?');
    expect(alert.box.message).toMatch(/continuam guardados aqui/);
    await alert.press('Cancelar');
    expect(signOut).not.toHaveBeenCalled();
    await alert.press('Sair');
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Você saiu da conta neste aparelho')).toBeTruthy();
    expect(await screen.findByText('Usando sem conta')).toBeTruthy();
    alert.spy.mockRestore();
  });

  it('sessão encerrada: explica sem alarme, oferece entrar de novo ou usar como visitante', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/perfil' });
    await ready();
    await act(async () =>
      useAuthStore.getState().set({ status: 'expired', cloudAvailable: true, account: null }),
    );
    expect(await screen.findByText('Sessão encerrada')).toBeTruthy();
    expect(screen.getByText(/Seus registros continuam neste aparelho/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Usar como visitante/ })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Entrar novamente' }));
    await waitFor(() => expect(router.getPathname()).toBe('/entrar'));
    expect(await screen.findByText(/Sua sessão terminou/)).toBeTruthy();
  });
});
