/**
 * @jest-environment node
 */
import { createChunkedSecureStorage, secureKey, type SecureStoreLike } from '@/cloud/secureStorage';

function fakeSecureStore() {
  const data = new Map<string, string>();
  const store: SecureStoreLike = {
    getItemAsync: async (k) => data.get(k) ?? null,
    setItemAsync: async (k, v) => {
      if (!/^[\w.-]+$/.test(k)) throw new Error('chave inválida');
      if (new TextEncoder().encode(v).length > 2048) throw new Error('valor grande demais');
      data.set(k, v);
    },
    deleteItemAsync: async (k) => void data.delete(k),
  };
  return { store, data };
}

// Sessão típica: dois tokens longos + dados do usuário com acentos (até 4 bytes por caractere).
const session = JSON.stringify({
  access_token: 'a'.repeat(1400),
  refresh_token: 'r'.repeat(60),
  user: {
    id: 'u1',
    email: 'ana@example.test',
    user_metadata: { full_name: 'Ana Conceição 🙏'.repeat(40) },
  },
});

describe('armazenamento seguro da sessão', () => {
  it('guarda e lê um valor grande em pedaços aceitos pelo armazenamento seguro', async () => {
    const { store, data } = fakeSecureStore();
    const storage = createChunkedSecureStorage(store);
    await storage.setItem('sb-abc-auth-token', session);
    expect(await storage.getItem('sb-abc-auth-token')).toBe(session);
    expect(data.size).toBeGreaterThan(2);
    for (const [k, v] of data) {
      expect(k).toMatch(/^verbum\.[\w.-]+$/);
      expect(new TextEncoder().encode(v).length).toBeLessThanOrEqual(2048);
    }
  });

  it('ao gravar um valor menor, remove os pedaços que sobraram', async () => {
    const { store, data } = fakeSecureStore();
    const storage = createChunkedSecureStorage(store);
    await storage.setItem('k', session);
    const before = data.size;
    await storage.setItem('k', 'curto');
    expect(await storage.getItem('k')).toBe('curto');
    expect(data.size).toBeLessThan(before);
    expect(data.size).toBe(2); // índice + 1 pedaço
  });

  it('remover apaga o índice e todos os pedaços', async () => {
    const { store, data } = fakeSecureStore();
    const storage = createChunkedSecureStorage(store);
    await storage.setItem('k', session);
    await storage.removeItem('k');
    expect(data.size).toBe(0);
    expect(await storage.getItem('k')).toBeNull();
  });

  it('pedaço perdido: a sessão é descartada em vez de ser usada incompleta', async () => {
    const { store, data } = fakeSecureStore();
    const storage = createChunkedSecureStorage(store);
    await storage.setItem('k', session);
    data.delete(`${secureKey('k')}.part1`);
    expect(await storage.getItem('k')).toBeNull();
    expect(data.size).toBe(0);
  });

  it('nomes de chave com caracteres não aceitos são adaptados', () => {
    expect(secureKey('sb-x-auth-token-code-verifier')).toBe('verbum.sb-x-auth-token-code-verifier');
    expect(secureKey('a/b:c')).toBe('verbum.a_b_c');
  });
});
