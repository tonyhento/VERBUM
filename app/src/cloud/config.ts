/**
 * Configuração do Supabase (Etapa 6.1, D-054).
 *
 * O app só conhece a URL do projeto e a chave pública ("publishable" ou a antiga "anon").
 * Elas vêm de variáveis de ambiente EXPO_PUBLIC_*, que o Expo embute no pacote do app:
 * por isso nenhuma chave administrativa (secret / service_role) pode chegar aqui, e esta
 * validação recusa uma se aparecer por engano.
 *
 * Sem configuração, o app funciona normalmente como visitante (local primeiro): a nuvem
 * é opcional e nunca bloqueia a Bíblia, o Diário ou qualquer função essencial.
 */

export type CloudConfigProblem =
  /** Só uma das duas variáveis foi preenchida. */
  | 'incomplete'
  /** URL ausente, malformada ou sem HTTPS fora do ambiente local. */
  | 'url'
  /** Chave administrativa (secret / service_role): nunca pode ir para o app. */
  | 'secret_key'
  /** Chave em formato desconhecido. */
  | 'key';

export type CloudConfig =
  | { status: 'ready'; url: string; publishableKey: string }
  | { status: 'not_configured' }
  | { status: 'invalid'; problem: CloudConfigProblem };

/** Hosts aceitos sem HTTPS: só desenvolvimento local (máquina, emulador Android). */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '10.0.2.2']);

function decodeBase64Url(segment: string): string | null {
  try {
    const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    return globalThis.atob(padded);
  } catch {
    return null;
  }
}

/** Papel declarado numa chave JWT antiga do Supabase ("anon" ou "service_role"). */
function jwtRole(key: string): string | null {
  const parts = key.split('.');
  if (parts.length !== 3 || !parts[1]) return null;
  const json = decodeBase64Url(parts[1]);
  if (!json) return null;
  try {
    const payload: unknown = JSON.parse(json);
    if (payload && typeof payload === 'object' && 'role' in payload) {
      const role = (payload as { role: unknown }).role;
      return typeof role === 'string' ? role : null;
    }
  } catch {
    return null;
  }
  return null;
}

function normalizeUrl(raw: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  const isLocal = LOCAL_HOSTS.has(parsed.hostname);
  if (parsed.protocol !== 'https:' && !(isLocal && parsed.protocol === 'http:')) return null;
  if (parsed.username || parsed.password || parsed.search || parsed.hash) return null;
  if (parsed.pathname !== '/' && parsed.pathname !== '') return null;
  return `${parsed.protocol}//${parsed.host}`;
}

export function parseCloudConfig(env: { url?: string | null; key?: string | null }): CloudConfig {
  const url = env.url?.trim() ?? '';
  const key = env.key?.trim() ?? '';
  if (!url && !key) return { status: 'not_configured' };
  if (!url || !key) return { status: 'invalid', problem: 'incomplete' };

  if (key.startsWith('sb_secret_')) return { status: 'invalid', problem: 'secret_key' };
  const role = key.startsWith('eyJ') ? jwtRole(key) : null;
  if (role && role !== 'anon') return { status: 'invalid', problem: 'secret_key' };
  const isPublishable = /^sb_publishable_[A-Za-z0-9_-]{8,}$/.test(key);
  if (!isPublishable && role !== 'anon') return { status: 'invalid', problem: 'key' };

  const normalized = normalizeUrl(url);
  if (!normalized) return { status: 'invalid', problem: 'url' };

  return { status: 'ready', url: normalized, publishableKey: key };
}

/**
 * Lê a configuração embutida no build. O acesso precisa ser literal
 * (`process.env.EXPO_PUBLIC_...`) para o Expo substituir o valor no pacote.
 */
export function readCloudConfig(): CloudConfig {
  return parseCloudConfig({
    url: process.env.EXPO_PUBLIC_SUPABASE_URL,
    key: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
