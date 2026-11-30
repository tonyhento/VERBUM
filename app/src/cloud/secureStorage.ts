/**
 * Armazenamento da sessão do Supabase no armazenamento seguro do aparelho (Etapa 6.2, D-057).
 *
 * No Android, o expo-secure-store cifra os valores com uma chave do Android Keystore.
 * A sessão do Supabase (tokens + dados básicos do usuário) pode passar do tamanho que o
 * armazenamento seguro aceita com folga, então o valor é dividido em pedaços pequenos,
 * todos guardados no próprio armazenamento seguro. Nada da sessão vai para o SQLite, para
 * arquivos comuns ou para logs.
 */
import type { AuthStorage } from './client';

/** Subconjunto do expo-secure-store usado aqui (permite testar sem o módulo nativo). */
export interface SecureStoreLike {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

const MANIFEST_PREFIX = 'verbum-chunks:';
/** Bem abaixo de 2048 bytes mesmo com caracteres de 4 bytes em UTF-8. */
export const DEFAULT_CHUNK_CHARS = 480;

/** O armazenamento seguro só aceita letras, números, ".", "-" e "_". */
export function secureKey(key: string): string {
  return `verbum.${key.replace(/[^\w.-]/g, '_')}`;
}

function chunkKey(base: string, index: number): string {
  return `${base}.part${index}`;
}

function chunkCount(manifest: string | null): number | null {
  if (!manifest?.startsWith(MANIFEST_PREFIX)) return null;
  const n = Number(manifest.slice(MANIFEST_PREFIX.length));
  return Number.isInteger(n) && n >= 0 && n <= 1000 ? n : null;
}

export function createChunkedSecureStorage(
  store: SecureStoreLike,
  chunkChars: number = DEFAULT_CHUNK_CHARS,
): AuthStorage {
  async function removeChunks(base: string, from: number, to: number): Promise<void> {
    for (let i = from; i < to; i += 1) await store.deleteItemAsync(chunkKey(base, i));
  }

  return {
    async getItem(key) {
      const base = secureKey(key);
      const manifest = await store.getItemAsync(base);
      const count = chunkCount(manifest);
      if (count === null) return manifest; // valor curto, gravado sem pedaços
      const parts: string[] = [];
      for (let i = 0; i < count; i += 1) {
        const part = await store.getItemAsync(chunkKey(base, i));
        if (part === null) {
          // pedaço perdido: a sessão está incompleta e não deve ser usada
          await removeChunks(base, 0, count);
          await store.deleteItemAsync(base);
          return null;
        }
        parts.push(part);
      }
      return parts.join('');
    },

    async setItem(key, value) {
      const base = secureKey(key);
      const previous = chunkCount(await store.getItemAsync(base)) ?? 0;
      const parts: string[] = [];
      for (let i = 0; i < value.length; i += chunkChars) parts.push(value.slice(i, i + chunkChars));
      // grava os pedaços antes do índice: uma interrupção no meio nunca deixa um índice
      // apontando para pedaços que ainda não existem
      for (let i = 0; i < parts.length; i += 1)
        await store.setItemAsync(chunkKey(base, i), parts[i] ?? '');
      await store.setItemAsync(base, `${MANIFEST_PREFIX}${parts.length}`);
      await removeChunks(base, parts.length, previous);
    },

    async removeItem(key) {
      const base = secureKey(key);
      const count = chunkCount(await store.getItemAsync(base)) ?? 0;
      await store.deleteItemAsync(base);
      await removeChunks(base, 0, count);
    },
  };
}
