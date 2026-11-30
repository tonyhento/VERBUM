/**
 * @jest-environment node
 */
import { parseCloudConfig, readCloudConfig } from '@/cloud/config';
import { classifyCloudError, describeCloudError, isRetryable } from '@/cloud/errors';
import { configureCloudStorage, getCloudClient, resetCloudClientForTests } from '@/cloud/client';

const PUBLISHABLE = 'sb_publishable_AbCdEf0123456789xyz';
const URL_OK = 'https://abcdefghijklmnop.supabase.co';

function fakeJwt(payload: object): string {
  const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc(payload)}.assinatura`;
}

/**
 * Define as variáveis só durante `fn`, alterando o próprio process.env (nunca trocando o
 * objeto: o código do app pode guardar uma referência a ele).
 */
function withEnv(vars: { url: string; key: string }, fn: () => void): void {
  const names = ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'] as const;
  const saved = names.map((n) => process.env[n]);
  process.env.EXPO_PUBLIC_SUPABASE_URL = vars.url;
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = vars.key;
  try {
    fn();
  } finally {
    names.forEach((n, i) => {
      const value = saved[i];
      if (value === undefined) delete process.env[n];
      else process.env[n] = value;
    });
    resetCloudClientForTests();
  }
}

const memoryStorage = () => {
  const m = new Map<string, string>();
  return {
    getItem: async (k: string) => m.get(k) ?? null,
    setItem: async (k: string, v: string) => void m.set(k, v),
    removeItem: async (k: string) => void m.delete(k),
  };
};

describe('configuração da nuvem', () => {
  it('sem variáveis: não configurada (app segue como visitante)', () => {
    expect(parseCloudConfig({})).toEqual({ status: 'not_configured' });
    expect(parseCloudConfig({ url: '  ', key: '' })).toEqual({ status: 'not_configured' });
  });

  it('aceita URL https e chave publishable; normaliza a barra final', () => {
    expect(parseCloudConfig({ url: `${URL_OK}/`, key: PUBLISHABLE })).toEqual({
      status: 'ready',
      url: URL_OK,
      publishableKey: PUBLISHABLE,
    });
  });

  it('aceita a chave anon antiga (JWT com role anon)', () => {
    const anon = fakeJwt({ role: 'anon', iss: 'supabase' });
    expect(parseCloudConfig({ url: URL_OK, key: anon }).status).toBe('ready');
  });

  it('recusa chaves administrativas: secret e service_role', () => {
    expect(parseCloudConfig({ url: URL_OK, key: 'sb_secret_AbCdEf0123456789' })).toEqual({
      status: 'invalid',
      problem: 'secret_key',
    });
    expect(parseCloudConfig({ url: URL_OK, key: fakeJwt({ role: 'service_role' }) })).toEqual({
      status: 'invalid',
      problem: 'secret_key',
    });
  });

  it('recusa configuração incompleta, chave desconhecida e URL insegura ou malformada', () => {
    expect(parseCloudConfig({ url: URL_OK })).toEqual({ status: 'invalid', problem: 'incomplete' });
    expect(parseCloudConfig({ url: URL_OK, key: 'qualquer-coisa' })).toEqual({
      status: 'invalid',
      problem: 'key',
    });
    for (const url of [
      'http://abcdefghijklmnop.supabase.co',
      'não é url',
      `${URL_OK}/rest/v1`,
      `${URL_OK}?x=1`,
      'https://user:pass@abc.supabase.co',
    ]) {
      expect(parseCloudConfig({ url, key: PUBLISHABLE })).toEqual({
        status: 'invalid',
        problem: 'url',
      });
    }
  });

  it('permite http só no ambiente local (máquina e emulador Android)', () => {
    expect(parseCloudConfig({ url: 'http://127.0.0.1:54321', key: PUBLISHABLE }).status).toBe(
      'ready',
    );
    expect(parseCloudConfig({ url: 'http://10.0.2.2:54321', key: PUBLISHABLE }).status).toBe(
      'ready',
    );
  });

  it('sem as variáveis, não há cliente nem chamada de rede (modo só no aparelho)', () => {
    resetCloudClientForTests();
    withEnv({ url: '', key: '' }, () => {
      expect(readCloudConfig()).toEqual({ status: 'not_configured' });
      configureCloudStorage(memoryStorage());
      expect(getCloudClient()).toBeNull();
    });
  });

  it('com configuração válida e armazenamento definido, cria um único cliente', () => {
    resetCloudClientForTests();
    withEnv({ url: URL_OK, key: PUBLISHABLE }, () => {
      expect(getCloudClient()).toBeNull(); // sem armazenamento seguro, nada de sessão
      configureCloudStorage(memoryStorage());
      const client = getCloudClient();
      expect(client).not.toBeNull();
      expect(getCloudClient()).toBe(client);
      expect(typeof client?.from('journal_entries').select).toBe('function');
    });
  });
});

describe('falhas de comunicação', () => {
  it('distingue sem internet, tempo esgotado e serviço fora do ar', () => {
    expect(classifyCloudError(new TypeError('Network request failed')).kind).toBe('offline');
    expect(classifyCloudError(new TypeError('Failed to fetch')).kind).toBe('offline');
    expect(
      classifyCloudError({ name: 'AuthRetryableFetchError', message: 'x', status: 0 }).kind,
    ).toBe('offline');
    expect(classifyCloudError({ name: 'AbortError', message: 'aborted' }).kind).toBe('timeout');
    expect(classifyCloudError({ status: 503, message: 'x' }).kind).toBe('unavailable');
  });

  it('distingue sessão recusada de acesso negado', () => {
    expect(classifyCloudError({ status: 401 }).kind).toBe('unauthorized');
    expect(classifyCloudError({ code: 'PGRST303', message: 'JWT expired' }).kind).toBe(
      'unauthorized',
    );
    expect(
      classifyCloudError({ code: '42501', message: 'new row violates row-level security policy' })
        .kind,
    ).toBe('forbidden');
  });

  it('conflito de revisão, limite de envios e dados inválidos', () => {
    expect(classifyCloudError({ code: 'PT409', message: 'stale_revision' }).kind).toBe('conflict');
    expect(classifyCloudError({ code: '23505', message: 'duplicate key' }).kind).toBe('conflict');
    expect(classifyCloudError({ code: 'over_email_send_rate_limit', status: 429 }).kind).toBe(
      'rate_limited',
    );
    expect(classifyCloudError({ code: '23514', message: 'check violation' }).kind).toBe('invalid');
    expect(classifyCloudError(new Error('???')).kind).toBe('unknown');
  });

  it('só repete falhas passageiras', () => {
    expect(isRetryable('offline')).toBe(true);
    expect(isRetryable('rate_limited')).toBe(true);
    expect(isRetryable('unavailable')).toBe(true);
    expect(isRetryable('unauthorized')).toBe(false);
    expect(isRetryable('conflict')).toBe(false);
    expect(isRetryable('forbidden')).toBe(false);
  });

  it('a descrição nunca inclui a mensagem do servidor (pode conter dados pessoais)', () => {
    const e = classifyCloudError({
      code: '23505',
      status: 409,
      message: 'duplicate key value',
      details: 'Key (owner_id, body)=(abc, minha oração secreta) already exists.',
    });
    const text = describeCloudError(e);
    expect(text).toBe('conflict · 23505 · 409');
    expect(text).not.toMatch(/oração|owner_id|duplicate/);
  });
});
