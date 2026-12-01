/**
 * Entrar com Google no Android (Etapa 6.3, D-062).
 *
 * Fluxo nativo, sem navegador:
 *   1. a seleção de conta do próprio Android abre (@react-native-google-signin/google-signin);
 *   2. o Google devolve um ID token emitido para o cliente OAuth "Web" do VERBUM;
 *   3. o token é entregue ao Supabase Auth (`signInWithIdToken`), que confere assinatura,
 *      emissor, validade e público (aud) contra os Client IDs cadastrados no painel;
 *   4. a sessão do Supabase passa pelo mesmo gerenciador da Etapa 6.2 (`session.ts`):
 *      armazenamento seguro, identidade local isolada, renovação e saída.
 *
 * Segurança e privacidade:
 *   - o app só conhece o Client ID Web (público). O segredo do cliente OAuth fica só no
 *     painel do Supabase; nada aqui o lê;
 *   - só os escopos básicos (openid, e-mail, perfil); nenhum acesso offline ao Google;
 *   - tokens nunca são registrados em log nem guardados fora do Supabase Auth (que usa o
 *     armazenamento seguro);
 *   - nenhuma verificação de token é desligada para contornar configuração errada: um
 *     token recusado vira `rejected` e a tela pede para tentar de novo.
 *
 * Disponibilidade: o módulo nativo não existe no Expo Go. Lá (e sem o Client ID
 * configurado) o botão continua visível, mas desativado, sem simular login.
 */
import type { Session } from '@supabase/supabase-js';
import { TurboModuleRegistry } from 'react-native';

import { classifyCloudError } from './errors';

/** Por que o botão do Google está ou não disponível nesta instalação. */
export type GoogleAvailability =
  /** Client ID configurado e módulo nativo presente: o botão funciona. */
  | 'ready'
  /** Configurado, mas rodando sem o módulo nativo (Expo Go): só na versão instalada. */
  | 'needs_build'
  /** Sem Client ID (ou inválido) ou sem Supabase: ainda não disponível. */
  | 'not_configured';

export type GoogleSignInResult =
  | { status: 'success' }
  /** O usuário fechou a seleção de conta. Não é erro; nada é exibido. */
  | { status: 'cancelled' }
  /** Já existe uma tentativa em andamento (toque duplo). */
  | { status: 'busy' }
  /** Sem conexão ou tempo esgotado (Google ou Supabase). */
  | { status: 'offline' }
  /** Google Play Services ausente, desativado ou desatualizado. */
  | { status: 'play_services' }
  /** Configuração externa errada: SHA-1, pacote ou Client ID não conferem (DEVELOPER_ERROR). */
  | { status: 'misconfigured' }
  /** O Supabase recusou o token (Client ID não cadastrado, token inválido ou expirado). */
  | { status: 'rejected' }
  /** Serviço indisponível ou limite de tentativas atingido. */
  | { status: 'unavailable' }
  | { status: 'unknown' };

// ---------------------------------------------------------------------------
// Configuração (pública)
// ---------------------------------------------------------------------------

/** Formato de um Client ID OAuth do Google ("123…-abc….apps.googleusercontent.com"). */
const CLIENT_ID = /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/;

export function parseGoogleWebClientId(raw: string | null | undefined): string | null {
  const value = raw?.trim() ?? '';
  return CLIENT_ID.test(value) ? value : null;
}

/** Client ID Web embutido no build. O acesso precisa ser literal para o Expo substituir. */
export function readGoogleWebClientId(): string | null {
  return parseGoogleWebClientId(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID);
}

// ---------------------------------------------------------------------------
// Módulo nativo (só existe em development build / APK)
// ---------------------------------------------------------------------------

interface NativeErrorLike {
  code?: unknown;
}

/** Subconjunto da biblioteca usado aqui (permite testar sem o módulo nativo). */
export interface GoogleNativeLike {
  configure(options: { webClientId: string; offlineAccess: false; scopes: string[] }): void;
  hasPlayServices(options: { showPlayServicesUpdateDialog: boolean }): Promise<boolean>;
  signIn(): Promise<
    { type: 'success'; data: { idToken: string | null } } | { type: 'cancelled'; data: null }
  >;
  signOut(): Promise<unknown>;
  statusCodes: {
    IN_PROGRESS: string;
    PLAY_SERVICES_NOT_AVAILABLE: string;
    SIGN_IN_CANCELLED: string;
  };
}

/**
 * Carrega a biblioteca só se o módulo nativo estiver no build. No Expo Go, importar a
 * biblioteca derrubaria o app (ela exige o módulo ao ser carregada), por isso a
 * verificação vem antes do `require`.
 */
export function loadGoogleNative(): GoogleNativeLike | null {
  try {
    if (!TurboModuleRegistry.get('RNGoogleSignin')) return null;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const lib = require('@react-native-google-signin/google-signin') as {
      GoogleSignin: Omit<GoogleNativeLike, 'statusCodes'>;
      statusCodes: GoogleNativeLike['statusCodes'];
    };
    const { GoogleSignin, statusCodes } = lib;
    return {
      configure: (o) => GoogleSignin.configure(o),
      hasPlayServices: (o) => GoogleSignin.hasPlayServices(o),
      signIn: () => GoogleSignin.signIn(),
      signOut: () => GoogleSignin.signOut(),
      statusCodes,
    };
  } catch {
    return null;
  }
}

export function googleAvailability(
  cloudReady: boolean,
  webClientId: string | null,
  native: GoogleNativeLike | null,
): GoogleAvailability {
  if (!cloudReady || !webClientId) return 'not_configured';
  return native ? 'ready' : 'needs_build';
}

// ---------------------------------------------------------------------------
// Fluxo de entrada
// ---------------------------------------------------------------------------

/** Subconjunto de `supabase.auth` usado aqui. */
export interface IdTokenAuthLike {
  signInWithIdToken(credentials: { provider: 'google'; token: string }): Promise<{
    data: { session: Session | null };
    error: unknown;
  }>;
}

export interface GoogleSignInOptions {
  native: GoogleNativeLike;
  auth: IdTokenAuthLike;
  webClientId: string;
  /** Torna a sessão a identidade ativa (`SessionManager.completeSignIn`). */
  onSession: (session: Session) => Promise<void>;
}

/** Códigos de status do Google Play Services (CommonStatusCodes) que importam aqui. */
const NETWORK_ERROR = '7';
const DEVELOPER_ERROR = '10';

function nativeCode(error: unknown): string | null {
  const code = (error as NativeErrorLike | null)?.code;
  return typeof code === 'string' || typeof code === 'number' ? String(code) : null;
}

function fromNativeError(
  error: unknown,
  codes: GoogleNativeLike['statusCodes'],
): GoogleSignInResult {
  const code = nativeCode(error);
  if (code === codes.SIGN_IN_CANCELLED) return { status: 'cancelled' };
  if (code === codes.IN_PROGRESS) return { status: 'busy' };
  if (code === codes.PLAY_SERVICES_NOT_AVAILABLE) return { status: 'play_services' };
  if (code === NETWORK_ERROR) return { status: 'offline' };
  if (code === DEVELOPER_ERROR) return { status: 'misconfigured' };
  return { status: 'unknown' };
}

function fromSupabaseError(error: unknown): GoogleSignInResult {
  const { kind } = classifyCloudError(error);
  if (kind === 'offline' || kind === 'timeout') return { status: 'offline' };
  if (kind === 'rate_limited' || kind === 'unavailable') return { status: 'unavailable' };
  if (kind === 'invalid' || kind === 'unauthorized' || kind === 'forbidden')
    return { status: 'rejected' };
  return { status: 'unknown' };
}

export function createGoogleSignIn({ native, auth, webClientId, onSession }: GoogleSignInOptions) {
  let configured = false;
  let inFlight: Promise<GoogleSignInResult> | null = null;

  /** Esquece a conta escolhida no Google, para a próxima tentativa abrir a seleção. */
  async function forgetGoogleAccount(): Promise<void> {
    try {
      await native.signOut();
    } catch {
      // sem conta do Google em cache: nada a fazer
    }
  }

  async function run(): Promise<GoogleSignInResult> {
    if (!configured) {
      // Só escopos básicos; sem acesso offline nem código de servidor.
      native.configure({ webClientId, offlineAccess: false, scopes: [] });
      configured = true;
    }

    try {
      // Se faltar ou estiver desatualizado, o próprio Android oferece a atualização.
      const available = await native.hasPlayServices({ showPlayServicesUpdateDialog: true });
      if (!available) return { status: 'play_services' };
    } catch (error) {
      const result = fromNativeError(error, native.statusCodes);
      return result.status === 'unknown' ? { status: 'play_services' } : result;
    }

    let idToken: string | null;
    try {
      const response = await native.signIn();
      if (response.type === 'cancelled') return { status: 'cancelled' };
      idToken = response.data.idToken;
    } catch (error) {
      return fromNativeError(error, native.statusCodes);
    }
    // Sem ID token, o Client ID Web não confere com o projeto do Google Cloud.
    if (!idToken) {
      await forgetGoogleAccount();
      return { status: 'misconfigured' };
    }

    let session: Session | null = null;
    try {
      const { data, error } = await auth.signInWithIdToken({ provider: 'google', token: idToken });
      if (error || !data.session) {
        await forgetGoogleAccount();
        return error ? fromSupabaseError(error) : { status: 'rejected' };
      }
      session = data.session;
    } catch (error) {
      await forgetGoogleAccount();
      return fromSupabaseError(error);
    }

    try {
      await onSession(session);
    } catch {
      // Falha local ao trocar de identidade (raro). A sessão ficou guardada e o evento
      // SIGNED_IN do Supabase tenta de novo; nada é apagado.
      return { status: 'unknown' };
    }
    return { status: 'success' };
  }

  return {
    /** Abre a seleção de conta e entra. Toques repetidos reaproveitam a mesma tentativa. */
    signIn(): Promise<GoogleSignInResult> {
      if (inFlight) return inFlight;
      inFlight = run().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
    /** Usado ao sair da conta do VERBUM: a próxima entrada volta a perguntar a conta. */
    forgetGoogleAccount,
  };
}

export type GoogleSignIn = ReturnType<typeof createGoogleSignIn>;
