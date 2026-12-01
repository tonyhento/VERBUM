/**
 * Sessão da conta e identidade local (Etapa 6.2, D-056).
 *
 * Liga a sessão do Supabase Auth à identidade ativa do SQLite (`owners`):
 *   - visitante é o padrão e funciona sem internet e sem Supabase;
 *   - ao entrar, a conta vira a identidade ativa (`owner_id` = id da conta). Os dados do
 *     visitante ficam onde estão: nada é copiado nem enviado sem confirmação (Etapa 6.5);
 *   - a sessão é restaurada ao abrir o app e renovada sozinha enquanto o app está em uso;
 *   - sem internet a sessão continua válida no aparelho; só uma recusa do servidor
 *     (sessão revogada/expirada) muda o estado para `expired`, sem apagar dados locais;
 *   - sair apaga a sessão do aparelho (mesmo sem internet) e volta ao visitante; os dados
 *     da conta continuam isolados no aparelho e não aparecem para o visitante.
 * Nenhum token é registrado em log ou guardado fora do armazenamento seguro.
 */
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';

import { GUEST_OWNER_ID, type Owner, type OwnerRepository } from '@/repositories/ownerRepository';
import {
  useAuthStore,
  type AccountInfo,
  type AuthProvider,
  type SignOutResult,
} from '@/state/authStore';

import { classifyCloudError, isRetryable } from './errors';

/** Subconjunto de `supabase.auth` usado aqui (permite testar sem rede). */
export interface AuthClientLike {
  getSession(): Promise<{ data: { session: Session | null }; error: unknown }>;
  onAuthStateChange(callback: (event: AuthChangeEvent, session: Session | null) => void): {
    data: { subscription: { unsubscribe: () => void } };
  };
  signOut(options: { scope: 'local' }): Promise<{ error: unknown }>;
  startAutoRefresh(): Promise<void>;
  stopAutoRefresh(): Promise<void>;
}

/** Subconjunto do AppState do React Native. */
export interface AppStateLike {
  currentState: string | null | undefined;
  addEventListener(type: 'change', listener: (state: string) => void): { remove: () => void };
}

export interface SessionManagerOptions {
  /** null quando a nuvem não está configurada: só o modo visitante existe. */
  auth: AuthClientLike | null;
  owners: OwnerRepository;
  /** Chamado depois que a identidade ativa mudou (recarregar preferências e telas). */
  onOwnerChanged: (owner: Owner) => Promise<void>;
  appState?: AppStateLike;
  /**
   * Chamado depois de sair da conta (ex.: esquecer a conta escolhida no Google, para a
   * próxima entrada perguntar de novo). Falhas aqui não impedem a saída.
   */
  afterSignOut?: () => Promise<void>;
}

/** Nome informado pelo provedor (o Google envia `full_name`/`name`). Só para exibição. */
function displayNameFrom(user: User): string | null {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  for (const key of ['full_name', 'name']) {
    const value = meta[key];
    if (typeof value === 'string' && value.trim()) return value.trim().slice(0, 80);
  }
  return null;
}

export function accountFromUser(user: User): AccountInfo {
  const raw = user.app_metadata?.provider;
  const provider: AuthProvider = raw === 'google' || raw === 'email' ? raw : 'other';
  return { userId: user.id, email: user.email ?? null, provider, name: displayNameFrom(user) };
}

export function createSessionManager({
  auth,
  owners,
  onOwnerChanged,
  appState,
  afterSignOut,
}: SessionManagerOptions) {
  const store = useAuthStore.getState;
  let subscription: { unsubscribe: () => void } | null = null;
  let appStateSubscription: { remove: () => void } | null = null;
  let signingOut = false;
  let stopped = false;

  async function activate(owner: Owner): Promise<void> {
    const current = await owners.getActiveOwner();
    if (current.id === owner.id) return;
    await owners.activate(owner);
    await onOwnerChanged(owner);
  }

  /**
   * A conta da sessão passa a ser a identidade ativa (troca isolada; nada é misturado).
   *
   * Ponto de integração da Etapa 6.5: quando a identidade anterior for o visitante e ele
   * tiver registros, é aqui que a importação será OFERECIDA (nunca automática). Até lá os
   * dados do visitante ficam intactos no aparelho, sob `owner_id = 'guest'`, e não são
   * enviados ao Supabase.
   */
  async function adopt(session: Session): Promise<void> {
    await activate({ id: session.user.id, kind: 'account' });
    store().set({ status: 'signedIn', account: accountFromUser(session.user), lastIssue: null });
  }

  async function handleEvent(event: AuthChangeEvent, session: Session | null): Promise<void> {
    if (stopped) return;
    if (event === 'SIGNED_OUT') {
      if (signingOut) return; // saída pedida pelo usuário: tratada em signOut()
      // Sessão encerrada pelo servidor (revogada/expirada). Os dados continuam no aparelho.
      const active = await owners.getActiveOwner();
      store().set({ status: active.kind === 'account' ? 'expired' : 'guest', lastIssue: null });
      return;
    }
    if (!session) return;
    if (event === 'SIGNED_IN') {
      await adopt(session);
      return;
    }
    // TOKEN_REFRESHED, USER_UPDATED, INITIAL_SESSION: só atualiza os dados exibidos,
    // e somente se a sessão é da identidade ativa.
    const active = await owners.getActiveOwner();
    if (active.id === session.user.id) {
      store().set({ status: 'signedIn', account: accountFromUser(session.user), lastIssue: null });
    }
  }

  function watchAppState(): void {
    if (!auth || !appState) return;
    const apply = (state: string | null | undefined) => {
      if (state === 'active') void auth.startAutoRefresh();
      else void auth.stopAutoRefresh();
    };
    apply(appState.currentState ?? 'active');
    appStateSubscription = appState.addEventListener('change', apply);
  }

  /** Encerra a sessão neste aparelho e volta ao visitante. Funciona sem internet. */
  async function signOut(): Promise<SignOutResult> {
    signingOut = true;
    let revokedOnServer = true;
    try {
      if (auth) {
        // scope 'local': a sessão é apagada do aparelho antes da chamada ao servidor
        const { error } = await auth.signOut({ scope: 'local' });
        if (error) revokedOnServer = false;
      }
      await activate({ id: GUEST_OWNER_ID, kind: 'guest' });
      store().set({ status: 'guest', account: null, lastIssue: null });
    } finally {
      signingOut = false;
    }
    if (afterSignOut) await afterSignOut().catch(() => undefined);
    return { revokedOnServer };
  }

  return {
    async start(): Promise<void> {
      const active = await owners.getActiveOwner();
      if (!auth) {
        store().set({
          cloudAvailable: false,
          status: active.kind === 'account' ? 'expired' : 'guest',
          account: null,
          signOut,
        });
        return;
      }
      store().set({ cloudAvailable: true, signOut });
      subscription = auth.onAuthStateChange((event, session) => {
        // O Supabase recomenda não aguardar chamadas dentro do callback.
        setTimeout(() => void handleEvent(event, session).catch(() => undefined), 0);
      }).data.subscription;

      const { data, error } = await auth.getSession();
      if (data.session) {
        await adopt(data.session);
      } else if (error && isRetryable(classifyCloudError(error).kind)) {
        // Sem internet ao renovar: a sessão continua guardada e será renovada depois.
        store().set({
          status: active.kind === 'account' ? 'signedIn' : 'guest',
          account:
            active.kind === 'account'
              ? { userId: active.id, email: null, provider: 'other', name: null }
              : null,
          lastIssue: classifyCloudError(error).kind,
        });
      } else {
        store().set({ status: active.kind === 'account' ? 'expired' : 'guest', account: null });
      }
      watchAppState();
    },

    signOut,

    /**
     * Entrada concluída por um provedor (Google na 6.3, e-mail na 6.4): a conta vira a
     * identidade ativa já, sem esperar o evento SIGNED_IN (que depois só confirma).
     */
    completeSignIn: adopt,

    stop(): void {
      stopped = true;
      subscription?.unsubscribe();
      appStateSubscription?.remove();
      subscription = null;
      appStateSubscription = null;
    },
  };
}

export type SessionManager = ReturnType<typeof createSessionManager>;
