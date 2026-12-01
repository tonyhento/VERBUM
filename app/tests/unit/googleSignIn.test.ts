/**
 * @jest-environment node
 *
 * Entrar com Google (Etapa 6.3) sem rede e sem o módulo nativo: a seleção de conta do
 * Android e o Supabase Auth são simulados; o fluxo, os erros e a proteção contra toques
 * duplicados são reais.
 */
import type { Session } from '@supabase/supabase-js';

import {
  createGoogleSignIn,
  googleAvailability,
  parseGoogleWebClientId,
  type GoogleNativeLike,
  type IdTokenAuthLike,
} from '@/cloud/googleSignIn';

const WEB_ID = '123456789012-abcdefghijklmnopqrstuvwxyz012345.apps.googleusercontent.com';
const ID_TOKEN = 'header.payload.signature';
const CODES = {
  IN_PROGRESS: 'IN_PROGRESS',
  PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
};

const session = { user: { id: 'u1' }, access_token: 'a', refresh_token: 'r' } as unknown as Session;

type SignInOutcome = Awaited<ReturnType<GoogleNativeLike['signIn']>> | { throw: unknown };

function fakeNative(
  opts: { playServices?: boolean | { throw: unknown }; signIn?: SignInOutcome } = {},
) {
  const calls = { configure: [] as unknown[], signIn: 0, signOut: 0 };
  let release: (() => void) | null = null;
  const native: GoogleNativeLike = {
    configure: (o) => void calls.configure.push(o),
    hasPlayServices: async () => {
      const p = opts.playServices ?? true;
      if (typeof p === 'object') throw p.throw;
      return p;
    },
    signIn: async () => {
      calls.signIn += 1;
      const outcome = opts.signIn ?? { type: 'success', data: { idToken: ID_TOKEN } };
      if ('throw' in outcome) throw outcome.throw;
      return outcome;
    },
    signOut: async () => {
      calls.signOut += 1;
    },
    statusCodes: CODES,
  };
  return {
    native,
    calls,
    hold: () => new Promise<void>((r) => (release = r)),
    release: () => release?.(),
  };
}

function fakeAuth(result: { session?: Session | null; error?: unknown; throw?: unknown } = {}) {
  const tokens: string[] = [];
  const auth: IdTokenAuthLike = {
    signInWithIdToken: async ({ provider, token }) => {
      expect(provider).toBe('google');
      tokens.push(token);
      if (result.throw) throw result.throw;
      return {
        data: { session: result.session === undefined ? session : result.session },
        error: result.error ?? null,
      };
    },
  };
  return { auth, tokens };
}

function setup(
  nativeOpts?: Parameters<typeof fakeNative>[0],
  authOpts?: Parameters<typeof fakeAuth>[0],
) {
  const n = fakeNative(nativeOpts);
  const a = fakeAuth(authOpts);
  const adopted: Session[] = [];
  const google = createGoogleSignIn({
    native: n.native,
    auth: a.auth,
    webClientId: WEB_ID,
    onSession: async (s) => void adopted.push(s),
  });
  return { google, native: n, auth: a, adopted };
}

describe('configuração do Google', () => {
  it('aceita só Client IDs no formato do Google', () => {
    expect(parseGoogleWebClientId(` ${WEB_ID} `)).toBe(WEB_ID);
    expect(parseGoogleWebClientId('')).toBeNull();
    expect(parseGoogleWebClientId(undefined)).toBeNull();
    expect(parseGoogleWebClientId('GOCSPX-segredo')).toBeNull();
    expect(parseGoogleWebClientId('https://evil.example/apps.googleusercontent.com')).toBeNull();
  });

  it('disponibilidade: precisa de Supabase, Client ID e módulo nativo', () => {
    const { native } = fakeNative();
    expect(googleAvailability(false, WEB_ID, native)).toBe('not_configured');
    expect(googleAvailability(true, null, native)).toBe('not_configured');
    expect(googleAvailability(true, WEB_ID, null)).toBe('needs_build');
    expect(googleAvailability(true, WEB_ID, native)).toBe('ready');
  });
});

describe('entrar com Google', () => {
  it('sucesso: seleção nativa → ID token → Supabase → identidade ativa', async () => {
    const { google, native, auth, adopted } = setup();
    await expect(google.signIn()).resolves.toEqual({ status: 'success' });
    expect(auth.tokens).toEqual([ID_TOKEN]);
    expect(adopted).toEqual([session]);
    // só escopos básicos, sem acesso offline
    expect(native.calls.configure).toEqual([
      { webClientId: WEB_ID, offlineAccess: false, scopes: [] },
    ]);
  });

  it('configura a biblioteca uma vez só', async () => {
    const { google, native } = setup();
    await google.signIn();
    await google.signIn();
    expect(native.calls.configure).toHaveLength(1);
  });

  it('cancelar a seleção de conta não é erro e não chama o Supabase', async () => {
    const { google, auth, adopted } = setup({ signIn: { type: 'cancelled', data: null } });
    await expect(google.signIn()).resolves.toEqual({ status: 'cancelled' });
    expect(auth.tokens).toEqual([]);
    expect(adopted).toEqual([]);
  });

  it('cancelamento informado como erro nativo também vira "cancelled"', async () => {
    const { google } = setup({ signIn: { throw: { code: CODES.SIGN_IN_CANCELLED } } });
    await expect(google.signIn()).resolves.toEqual({ status: 'cancelled' });
  });

  it('toques repetidos reaproveitam a mesma tentativa (sem pedido duplicado)', async () => {
    const n = fakeNative();
    const gate = n.hold();
    const native: GoogleNativeLike = {
      ...n.native,
      signIn: async () => {
        await gate;
        return n.native.signIn();
      },
    };
    const a = fakeAuth();
    const google = createGoogleSignIn({
      native,
      auth: a.auth,
      webClientId: WEB_ID,
      onSession: async () => {},
    });
    const first = google.signIn();
    const second = google.signIn();
    expect(second).toBe(first);
    n.release();
    await expect(first).resolves.toEqual({ status: 'success' });
    expect(n.calls.signIn).toBe(1);
    expect(a.tokens).toHaveLength(1);
    // terminada a tentativa, um novo toque começa outra
    await google.signIn();
    expect(n.calls.signIn).toBe(2);
  });

  it('IN_PROGRESS do Google vira "busy"', async () => {
    const { google } = setup({ signIn: { throw: { code: CODES.IN_PROGRESS } } });
    await expect(google.signIn()).resolves.toEqual({ status: 'busy' });
  });

  it('sem Google Play Services: "play_services", sem abrir a seleção', async () => {
    const off = setup({ playServices: false });
    await expect(off.google.signIn()).resolves.toEqual({ status: 'play_services' });
    expect(off.native.calls.signIn).toBe(0);
    const thrown = setup({ playServices: { throw: { code: CODES.PLAY_SERVICES_NOT_AVAILABLE } } });
    await expect(thrown.google.signIn()).resolves.toEqual({ status: 'play_services' });
  });

  it('sem internet no Google (código 7): "offline"', async () => {
    const { google, auth } = setup({ signIn: { throw: { code: '7' } } });
    await expect(google.signIn()).resolves.toEqual({ status: 'offline' });
    expect(auth.tokens).toEqual([]);
  });

  it('SHA-1, pacote ou Client ID errados (DEVELOPER_ERROR 10): "misconfigured"', async () => {
    const { google } = setup({ signIn: { throw: { code: '10' } } });
    await expect(google.signIn()).resolves.toEqual({ status: 'misconfigured' });
  });

  it('conta escolhida mas sem ID token: "misconfigured" e esquece a conta do Google', async () => {
    const { google, native, auth } = setup({
      signIn: { type: 'success', data: { idToken: null } },
    });
    await expect(google.signIn()).resolves.toEqual({ status: 'misconfigured' });
    expect(auth.tokens).toEqual([]);
    expect(native.calls.signOut).toBe(1);
  });

  it('sem internet ao falar com o Supabase: "offline", nada muda no aparelho', async () => {
    const { google, adopted, native } = setup(undefined, {
      throw: Object.assign(new TypeError('Network request failed'), { name: 'TypeError' }),
    });
    await expect(google.signIn()).resolves.toEqual({ status: 'offline' });
    expect(adopted).toEqual([]);
    expect(native.calls.signOut).toBe(1);
  });

  it('token recusado pelo Supabase (credencial inválida): "rejected", sem sessão', async () => {
    const { google, adopted, native } = setup(undefined, {
      session: null,
      error: { name: 'AuthApiError', status: 400, code: 'bad_jwt', message: 'detalhe do servidor' },
    });
    await expect(google.signIn()).resolves.toEqual({ status: 'rejected' });
    expect(adopted).toEqual([]);
    expect(native.calls.signOut).toBe(1);
  });

  it('Supabase fora do ar ou limite de tentativas: "unavailable"', async () => {
    const down = setup(undefined, { session: null, error: { status: 503 } });
    await expect(down.google.signIn()).resolves.toEqual({ status: 'unavailable' });
    const limited = setup(undefined, { session: null, error: { status: 429 } });
    await expect(limited.google.signIn()).resolves.toEqual({ status: 'unavailable' });
  });

  it('nunca registra o token em log', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
      jest.spyOn(console, m).mockImplementation(() => undefined),
    );
    const ok = setup();
    await ok.google.signIn();
    const bad = setup(undefined, { session: null, error: { status: 400 } });
    await bad.google.signIn();
    for (const spy of spies) {
      for (const call of spy.mock.calls) expect(JSON.stringify(call)).not.toContain(ID_TOKEN);
      spy.mockRestore();
    }
  });

  it('esquecer a conta do Google ignora falhas (ex.: nenhuma conta em cache)', async () => {
    const n = fakeNative();
    const google = createGoogleSignIn({
      native: { ...n.native, signOut: async () => Promise.reject(new Error('SIGN_IN_REQUIRED')) },
      auth: fakeAuth().auth,
      webClientId: WEB_ID,
      onSession: async () => {},
    });
    await expect(google.forgetGoogleAccount()).resolves.toBeUndefined();
  });
});
