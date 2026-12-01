import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mockDir = mkdtempSync(join(tmpdir(), 'verbum-account-ui-'));
jest.mock('expo-sqlite', () => jest.requireActual('../helpers/appHarness').mockExpoSqlite(mockDir));

/* eslint-disable import/first */
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

import type { GoogleSignInResult } from '@/cloud/googleSignIn';
import { useAuthStore } from '@/state/authStore';

import { appDir } from '../helpers/appHarness';
/* eslint-enable import/first */

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));

/** Espera a sessão terminar de iniciar (sem Supabase no teste: visitante). */
async function ready() {
  await waitFor(() => expect(useAuthStore.getState().status).not.toBe('starting'));
}

function captureAlert() {
  const box: { title?: string | null; message?: string | null; buttons: AlertButton[] } = {
    buttons: [],
  };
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
        account: { userId: 'u1', email: 'ana@example.test', provider: 'google', name: null },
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

  describe('entrar com Google (6.3)', () => {
    async function openSignIn(
      patch: Parameters<ReturnType<typeof useAuthStore.getState>['set']>[0],
    ) {
      const router = await renderRouter(appDir, { initialUrl: '/perfil' });
      await ready();
      await act(async () => useAuthStore.getState().set({ cloudAvailable: true, ...patch }));
      await fireEvent.press(
        await screen.findByRole('button', { name: 'Entrar ou criar conta, Opcional' }),
      );
      await waitFor(() => expect(router.getPathname()).toBe('/entrar'));
      return router;
    }

    it('no Expo Go (sem módulo nativo): botão desativado, avisa que é só na versão instalada', async () => {
      await openSignIn({ google: 'needs_build', signInWithGoogle: null });
      const google = await screen.findByRole('button', {
        name: 'Continuar com Google, na versão instalada',
      });
      expect(google.props.accessibilityState).toMatchObject({ disabled: true });
    });

    it('configurado: abre a seleção de conta e volta conectado', async () => {
      const signIn = jest.fn(async (): Promise<GoogleSignInResult> => {
        useAuthStore.getState().set({
          status: 'signedIn',
          account: { userId: 'u1', email: 'ana@example.test', provider: 'google', name: 'Ana' },
        });
        return { status: 'success' };
      });
      const router = await openSignIn({ google: 'ready', signInWithGoogle: signIn });
      const google = await screen.findByRole('button', { name: 'Continuar com Google' });
      expect(google.props.accessibilityState).toMatchObject({ disabled: false });
      // e-mail continua "em breve" (6.4)
      expect(screen.getByRole('button', { name: 'Continuar com e-mail, em breve' })).toBeTruthy();
      await fireEvent.press(google);
      await waitFor(() => expect(router.getPathname()).toBe('/perfil'));
      expect(signIn).toHaveBeenCalledTimes(1);
      // perfil mostra o nome enviado pelo Google, o e-mail e o tipo de conta
      expect(await screen.findByText('Ana')).toBeTruthy();
      expect(screen.getByText('ana@example.test')).toBeTruthy();
      expect(screen.getByText('Conta Google')).toBeTruthy();
    });

    it('cancelar a seleção: fica na tela, sem mensagem de erro', async () => {
      const signIn = jest.fn(async (): Promise<GoogleSignInResult> => ({ status: 'cancelled' }));
      const router = await openSignIn({ google: 'ready', signInWithGoogle: signIn });
      await fireEvent.press(await screen.findByRole('button', { name: 'Continuar com Google' }));
      await waitFor(() => expect(signIn).toHaveBeenCalled());
      expect(router.getPathname()).toBe('/entrar');
      expect(screen.queryByRole('alert')).toBeNull();
      expect(useAuthStore.getState().status).not.toBe('signedIn');
    });

    it.each([
      ['offline', /Sem conexão com a internet/],
      ['rejected', /Não foi possível confirmar sua conta Google/],
      ['misconfigured', /ainda não está configurado corretamente/],
      ['play_services', /Google Play Services/],
      ['unavailable', /indisponível agora/],
    ] as const)(
      'falha "%s": mensagem clara e o visitante continua funcionando',
      async (status, text) => {
        const signIn = jest.fn(async (): Promise<GoogleSignInResult> => ({ status }));
        const router = await openSignIn({ google: 'ready', signInWithGoogle: signIn });
        await fireEvent.press(await screen.findByRole('button', { name: 'Continuar com Google' }));
        expect(await screen.findByText(text)).toBeTruthy();
        expect(router.getPathname()).toBe('/entrar');
        await fireEvent.press(screen.getByRole('button', { name: 'Continuar sem conta' }));
        await waitFor(() => expect(router.getPathname()).toBe('/perfil'));
        expect(await screen.findByText('Usando sem conta')).toBeTruthy();
      },
    );

    it('enquanto entra, o botão fica desativado (sem pedidos duplicados)', async () => {
      let finish: (r: GoogleSignInResult) => void = () => undefined;
      const signIn = jest.fn(
        () => new Promise<GoogleSignInResult>((resolve) => (finish = resolve)),
      );
      await openSignIn({ google: 'ready', signInWithGoogle: signIn });
      const button = await screen.findByRole('button', { name: 'Continuar com Google' });
      // a tentativa fica pendurada de propósito: não aguardar o toque
      void fireEvent.press(button);
      void fireEvent.press(button);
      const busy = await screen.findByRole('button', { name: 'Continuar com Google, entrando…' });
      expect(busy.props.accessibilityState).toMatchObject({ disabled: true });
      void fireEvent.press(busy);
      expect(signIn).toHaveBeenCalledTimes(1);
      await act(async () => finish({ status: 'cancelled' }));
      expect(await screen.findByRole('button', { name: 'Continuar com Google' })).toBeTruthy();
    });
  });
});
