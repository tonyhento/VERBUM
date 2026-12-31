/**
 * @jest-environment node
 *
 * Entrar com Google na versão web (D-072), com Supabase e navegador simulados.
 */
import type { Session } from '@supabase/supabase-js';

import { createGoogleWeb, RETURN_KEY, type OAuthLike } from '@/cloud/googleWeb';

const session = { user: { id: 'u1' } } as unknown as Session;
const REDIRECT = 'https://exemplo.test/app/retorno.html';

function setup(saved?: string, over: Partial<OAuthLike> = {}) {
  const tab = new Map<string, string>(saved ? [[RETURN_KEY, saved]] : []);
  const visited: string[] = [];
  let back = () => {};
  const auth: OAuthLike = {
    signInWithOAuth: jest.fn(async () => ({ data: { url: 'https://login.test/' }, error: null })),
    exchangeCodeForSession: jest.fn(async () => ({ data: { session }, error: null })),
    ...over,
  };
  const google = createGoogleWeb({
    auth,
    redirectTo: REDIRECT,
    goTo: (url) => void visited.push(url),
    onComeBack: (cb) => void (back = cb),
    tab: { getItem: (k) => tab.get(k) ?? null, removeItem: (k) => void tab.delete(k) },
  });
  return { google, auth, tab, visited, comeBack: () => back() };
}

describe('Google na versão web', () => {
  it('leva a página ao login e volta a liberar o botão se a pessoa desistir', async () => {
    const s = setup();
    const result = s.google.signIn();
    await new Promise((r) => setTimeout(r, 0));
    expect(s.visited).toEqual(['https://login.test/']);
    expect(s.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo: REDIRECT,
        skipBrowserRedirect: true,
        queryParams: { prompt: 'select_account' },
      },
    });
    s.comeBack();
    await expect(result).resolves.toEqual({ status: 'cancelled' });
  });

  it('troca o código uma única vez', async () => {
    const s = setup('code=abc');
    await expect(s.google.finish()).resolves.toBe('signedIn');
    expect(s.auth.exchangeCodeForSession).toHaveBeenCalledWith('abc');
    await expect(s.google.finish()).resolves.toBe('none');
  });

  it.each([
    ['error=access_denied', 'cancelled'],
    ['error=server_error', 'failed'],
  ])('sem código (%s) não tenta entrar', async (saved, expected) => {
    const s = setup(saved);
    await expect(s.google.finish()).resolves.toBe(expected);
    expect(s.auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it('código recusado ou sem rede vira falha, sem derrubar o app', async () => {
    const refused = setup('code=x', {
      exchangeCodeForSession: async () => ({ data: { session: null }, error: new Error('x') }),
    });
    await expect(refused.google.finish()).resolves.toBe('failed');
    const offline = setup('code=x', {
      exchangeCodeForSession: async () => Promise.reject(new Error('rede')),
    });
    await expect(offline.google.finish()).resolves.toBe('failed');
  });
});
