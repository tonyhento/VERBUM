/**
 * Entrar com Google no navegador (D-072).
 *
 * O login nativo do Android (googleSignIn.ts) não existe na web. Aqui a página vai até o
 * Google e volta (Supabase Auth, OAuth com PKCE):
 *   1. `signIn` leva a página para o Google;
 *   2. o Google devolve para o Supabase, que devolve para `/app/retorno.html`;
 *   3. essa página guarda o código de uso único na aba e abre o app;
 *   4. `finish` troca o código pela sessão. Sem o verificador guardado neste navegador,
 *      o código não serve para nada.
 */
import type { Session } from '@supabase/supabase-js';

import type { GoogleSignInResult } from './googleSignIn';

/** Mesma chave usada em `public/retorno.html`. */
export const RETURN_KEY = 'verbum.retorno-login';

export interface OAuthLike {
  signInWithOAuth(credentials: {
    provider: 'google';
    options: {
      redirectTo: string;
      skipBrowserRedirect: true;
      queryParams: Record<string, string>;
    };
  }): Promise<{ data: { url: string | null }; error: unknown }>;
  exchangeCodeForSession(
    code: string,
  ): Promise<{ data: { session: Session | null }; error: unknown }>;
}

export interface GoogleWebOptions {
  auth: OAuthLike;
  /** Endereço de `retorno.html`; precisa estar em Redirect URLs no painel do Supabase. */
  redirectTo: string;
  goTo: (url: string) => void;
  /** Avisa se a pessoa voltou do Google pelo botão Voltar do navegador. */
  onComeBack: (callback: () => void) => void;
  tab: Pick<Storage, 'getItem' | 'removeItem'>;
}

export type ReturnResult = 'none' | 'signedIn' | 'cancelled' | 'failed';

export function createGoogleWeb({ auth, redirectTo, goTo, onComeBack, tab }: GoogleWebOptions) {
  return {
    async signIn(): Promise<GoogleSignInResult> {
      const { data, error } = await auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error || !data.url) return { status: 'unavailable' };
      const url = data.url;
      return new Promise((resolve) => {
        onComeBack(() => resolve({ status: 'cancelled' }));
        goTo(url);
      });
    },

    /** Conclui um login que acabou de voltar do Google, se houver. */
    async finish(): Promise<ReturnResult> {
      const raw = tab.getItem(RETURN_KEY);
      if (!raw) return 'none';
      tab.removeItem(RETURN_KEY);
      const params = new URLSearchParams(raw);
      const code = params.get('code');
      if (!code) return params.get('error') === 'access_denied' ? 'cancelled' : 'failed';
      try {
        const { data, error } = await auth.exchangeCodeForSession(code);
        return !error && data.session ? 'signedIn' : 'failed';
      } catch {
        return 'failed';
      }
    },
  };
}
