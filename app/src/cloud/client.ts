/**
 * Cliente Supabase do VERBUM (Etapa 6.1).
 *
 * Só é criado quando a configuração é válida (config.ts); sem ela, `getCloudClient()`
 * devolve null e o app segue como visitante, sem nenhuma chamada de rede.
 *
 * A sessão é guardada pelo armazenamento entregue em `configureCloudStorage` (Etapa 6.2:
 * armazenamento seguro do Android). Até lá não há cliente: nenhuma sessão é persistida
 * em armazenamento inseguro por padrão.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { readCloudConfig, type CloudConfig } from './config';
import type { Database } from './database.types';

export type VerbumSupabase = SupabaseClient<Database>;

/** Armazenamento assíncrono da sessão (mesma forma esperada pelo Supabase Auth). */
export interface AuthStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export function createCloudClient(
  config: Extract<CloudConfig, { status: 'ready' }>,
  storage: AuthStorage,
): VerbumSupabase {
  return createClient<Database>(config.url, config.publishableKey, {
    auth: {
      storage,
      persistSession: true,
      autoRefreshToken: true,
      // app nativo: não há URL de navegador para ler sessão
      detectSessionInUrl: false,
      // só o login da versão web usa: o código que volta na URL não vale sem o verificador
      flowType: 'pkce',
    },
  });
}

let storage: AuthStorage | null = null;
let client: VerbumSupabase | null = null;

/** Define o armazenamento da sessão (uma vez, na inicialização). */
export function configureCloudStorage(value: AuthStorage): void {
  storage = value;
  client = null;
}

/** Cliente pronto, ou null se a nuvem não estiver configurada (modo só local). */
export function getCloudClient(): VerbumSupabase | null {
  if (client) return client;
  const config = readCloudConfig();
  if (config.status !== 'ready' || !storage) return null;
  client = createCloudClient(config, storage);
  return client;
}

/** Só para testes. */
export function resetCloudClientForTests(): void {
  storage = null;
  client = null;
}
