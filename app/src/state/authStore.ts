import { create } from 'zustand';

import type { CloudErrorKind } from '@/cloud/errors';
import type { GoogleAvailability, GoogleSignInResult } from '@/cloud/googleSignIn';

/**
 * Estado da conta para a interface (Etapa 6.2). É só um espelho: a sessão fica no
 * armazenamento seguro (Supabase Auth) e a identidade ativa no SQLite (`owners`).
 *
 * - `starting`: verificando a sessão guardada (o app já funciona normalmente).
 * - `guest`: sem conta (visitante). Tudo funciona no aparelho.
 * - `signedIn`: conta conectada.
 * - `expired`: a sessão da conta terminou (revogada ou removida). Os dados da conta
 *   continuam no aparelho; é preciso entrar de novo para voltar a sincronizar.
 */
export type AuthStatus = 'starting' | 'guest' | 'signedIn' | 'expired';

export type AuthProvider = 'google' | 'email' | 'other';

export interface AccountInfo {
  userId: string;
  email: string | null;
  provider: AuthProvider;
  /** Nome enviado pelo provedor (ex.: Google), só para exibição. */
  name: string | null;
}

export interface SignOutResult {
  /** A sessão foi encerrada também no servidor (sem internet, só no aparelho). */
  revokedOnServer: boolean;
}

interface AuthState {
  status: AuthStatus;
  /** O app tem um projeto Supabase configurado (sem ele, só o modo visitante existe). */
  cloudAvailable: boolean;
  account: AccountInfo | null;
  /** Última falha de comunicação relevante (sem conexão etc.). Nunca contém dados. */
  lastIssue: CloudErrorKind | null;
  signOut: (() => Promise<SignOutResult>) | null;
  /** Entrar com Google (Etapa 6.3): disponibilidade e ação, definidas na inicialização. */
  google: GoogleAvailability;
  signInWithGoogle: (() => Promise<GoogleSignInResult>) | null;
  set: (patch: Partial<Omit<AuthState, 'set'>>) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'starting',
  cloudAvailable: false,
  account: null,
  lastIssue: null,
  signOut: null,
  google: 'not_configured',
  signInWithGoogle: null,
  set: (patch) => set(patch),
}));

/** Estado inicial (testes e troca de conta). */
export function resetAuthStore(): void {
  useAuthStore.setState({
    status: 'starting',
    cloudAvailable: false,
    account: null,
    lastIssue: null,
    signOut: null,
    google: 'not_configured',
    signInWithGoogle: null,
  });
}
