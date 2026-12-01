/**
 * @jest-environment node
 *
 * Sessão e identidade (Etapa 6.2) com SQLite real e um cliente de autenticação simulado
 * (o login real chega nas Etapas 6.3 e 6.4).
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { AuthChangeEvent, Session } from '@supabase/supabase-js';

import { createSessionManager, type AuthClientLike } from '@/cloud/session';
import { migrateUserDatabase } from '@/database/migrations';
import { createJournalRepository } from '@/repositories/journalRepository';
import { createOwnerRepository, type Owner } from '@/repositories/ownerRepository';
import { resetAuthStore, useAuthStore } from '@/state/authStore';

import { openNodeDatabase } from '../helpers/nodeSqlite';

const A = 'aaaaaaaa-0000-4000-8000-000000000001';
const B = 'bbbbbbbb-0000-4000-8000-000000000002';

const sessionFor = (id: string, provider = 'google', email = `${id.slice(0, 4)}@example.test`) =>
  ({
    user: { id, email, app_metadata: { provider } },
    access_token: 'x',
    refresh_token: 'y',
  }) as unknown as Session;

const offlineError = {
  name: 'AuthRetryableFetchError',
  message: 'Network request failed',
  status: 0,
};

function fakeAuth(
  opts: { session?: Session | null; getSessionError?: unknown; signOutError?: unknown } = {},
) {
  let listener: ((e: AuthChangeEvent, s: Session | null) => void) | null = null;
  const calls = { signOut: [] as unknown[], start: 0, stop: 0 };
  const auth: AuthClientLike = {
    getSession: async () => ({
      data: { session: opts.session ?? null },
      error: opts.getSessionError ?? null,
    }),
    onAuthStateChange: (cb) => {
      listener = cb;
      return { data: { subscription: { unsubscribe: () => (listener = null) } } };
    },
    signOut: async (o) => {
      calls.signOut.push(o);
      return { error: opts.signOutError ?? null };
    },
    startAutoRefresh: async () => void (calls.start += 1),
    stopAutoRefresh: async () => void (calls.stop += 1),
  };
  return { auth, calls, emit: (e: AuthChangeEvent, s: Session | null) => listener?.(e, s) };
}

function fakeAppState() {
  let fn: ((s: string) => void) | null = null;
  return {
    appState: {
      currentState: 'active',
      addEventListener: (_t: 'change', l: (s: string) => void) => {
        fn = l;
        return { remove: () => (fn = null) };
      },
    },
    change: (s: string) => fn?.(s),
  };
}

const flush = () => new Promise((r) => setTimeout(r, 20));

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'verbum-session-'));
  resetAuthStore();
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

async function setup(
  auth: AuthClientLike | null,
  activeOwner?: Owner,
  afterSignOut?: () => Promise<void>,
) {
  const db = openNodeDatabase(join(dir, 'user.db'));
  await migrateUserDatabase(db);
  const owners = createOwnerRepository(db);
  if (activeOwner) await owners.activate(activeOwner);
  const changed: string[] = [];
  const app = fakeAppState();
  const manager = createSessionManager({
    auth,
    owners,
    onOwnerChanged: async (o) => void changed.push(o.id),
    appState: app.appState,
    afterSignOut,
  });
  const journal = (ownerId: string) => createJournalRepository(db, ownerId);
  return { db, owners, manager, changed, app, journal };
}

const write = (j: ReturnType<typeof createJournalRepository>, body: string) =>
  j.create({ category: 'reflection', title: null, body, refs: [] });

describe('sessão e identidade (6.2)', () => {
  it('sem Supabase configurado: visitante, sem cliente e sem rede', async () => {
    const { manager, owners } = await setup(null);
    await manager.start();
    expect(useAuthStore.getState()).toMatchObject({
      status: 'guest',
      cloudAvailable: false,
      account: null,
    });
    expect((await owners.getActiveOwner()).id).toBe('guest');
    expect(await useAuthStore.getState().signOut?.()).toEqual({ revokedOnServer: true });
  });

  it('restaura a sessão guardada: a conta vira a identidade ativa e a renovação segue o app', async () => {
    const f = fakeAuth({ session: sessionFor(A) });
    const { manager, owners, changed, app } = await setup(f.auth);
    await manager.start();
    expect(useAuthStore.getState()).toMatchObject({
      status: 'signedIn',
      cloudAvailable: true,
      account: { userId: A, provider: 'google', email: 'aaaa@example.test' },
    });
    expect(await owners.getActiveOwner()).toEqual({ id: A, kind: 'account' });
    expect(changed).toEqual([A]);
    expect(f.calls.start).toBe(1);
    app.change('background');
    expect(f.calls.stop).toBe(1);
    app.change('active');
    expect(f.calls.start).toBe(2);
    manager.stop();
  });

  it('sem internet ao abrir: a conta continua ativa, nada é apagado e o problema é só de conexão', async () => {
    const f = fakeAuth({ getSessionError: offlineError });
    const { manager, owners, journal } = await setup(f.auth, { id: A, kind: 'account' });
    await write(journal(A), 'reflexão da conta A');
    await manager.start();
    expect(useAuthStore.getState()).toMatchObject({ status: 'signedIn', lastIssue: 'offline' });
    expect((await owners.getActiveOwner()).id).toBe(A);
    expect(await journal(A).list()).toHaveLength(1);
    manager.stop();
  });

  it('sessão recusada pelo servidor: estado "expired", dados da conta preservados no aparelho', async () => {
    const f = fakeAuth({ session: sessionFor(A) });
    const { manager, owners, journal } = await setup(f.auth);
    await manager.start();
    await write(journal(A), 'oração da conta A');
    f.emit('SIGNED_OUT', null);
    await flush();
    expect(useAuthStore.getState().status).toBe('expired');
    expect((await owners.getActiveOwner()).id).toBe(A);
    expect(await journal(A).list()).toHaveLength(1);
    manager.stop();
  });

  it('sair: sessão só deste aparelho, volta ao visitante e os dados não se misturam', async () => {
    const f = fakeAuth({ session: sessionFor(A) });
    const { manager, owners, journal, changed } = await setup(f.auth);
    await write(journal('guest'), 'registro do visitante');
    await manager.start();
    await write(journal(A), 'registro da conta A');
    expect((await journal(A).list()).map((e) => e.body)).toEqual(['registro da conta A']);

    const result = await useAuthStore.getState().signOut?.();
    expect(result).toEqual({ revokedOnServer: true });
    expect(f.calls.signOut).toEqual([{ scope: 'local' }]);
    expect(useAuthStore.getState()).toMatchObject({ status: 'guest', account: null });
    expect(await owners.getActiveOwner()).toEqual({ id: 'guest', kind: 'guest' });
    expect(changed).toEqual([A, 'guest']);
    // o visitante vê só os próprios registros; os da conta continuam guardados, isolados
    expect((await journal('guest').list()).map((e) => e.body)).toEqual(['registro do visitante']);
    expect(await journal(A).list()).toHaveLength(1);
    // o evento SIGNED_OUT da própria saída não vira "sessão encerrada"
    f.emit('SIGNED_OUT', null);
    await flush();
    expect(useAuthStore.getState().status).toBe('guest');
    manager.stop();
  });

  it('sair sem internet: sai do aparelho mesmo assim e informa que o servidor não foi avisado', async () => {
    const f = fakeAuth({ session: sessionFor(A), signOutError: offlineError });
    const { manager, owners } = await setup(f.auth);
    await manager.start();
    expect(await useAuthStore.getState().signOut?.()).toEqual({ revokedOnServer: false });
    expect((await owners.getActiveOwner()).id).toBe('guest');
    expect(useAuthStore.getState().status).toBe('guest');
    manager.stop();
  });

  it('entrar com outra conta troca a identidade sem mostrar nem migrar dados de ninguém', async () => {
    const f = fakeAuth({ session: sessionFor(A) });
    const { manager, owners, journal } = await setup(f.auth);
    await write(journal('guest'), 'do visitante');
    await manager.start();
    await write(journal(A), 'da conta A');
    f.emit('SIGNED_IN', sessionFor(B, 'email'));
    await flush();
    expect(await owners.getActiveOwner()).toEqual({ id: B, kind: 'account' });
    expect(useAuthStore.getState().account).toMatchObject({ userId: B, provider: 'email' });
    expect(await journal(B).list()).toHaveLength(0);
    expect(await journal(A).list()).toHaveLength(1);
    expect(await journal('guest').list()).toHaveLength(1);
    manager.stop();
  });

  it('renovação de token de outra identidade não altera a conta exibida', async () => {
    const f = fakeAuth({ session: sessionFor(A) });
    const { manager } = await setup(f.auth);
    await manager.start();
    f.emit('TOKEN_REFRESHED', sessionFor(B));
    await flush();
    expect(useAuthStore.getState().account?.userId).toBe(A);
    manager.stop();
  });
});

describe('entrada por provedor (6.3)', () => {
  const googleSession = (id: string) =>
    ({
      user: {
        id,
        email: 'maria@example.test',
        app_metadata: { provider: 'google' },
        user_metadata: { full_name: '  Maria Souza  ', avatar_url: 'https://x' },
      },
      access_token: 'x',
      refresh_token: 'y',
    }) as unknown as Session;

  it('entrar com Google a partir do visitante: conta ativa já, visitante intacto e não enviado', async () => {
    const f = fakeAuth();
    const { manager, owners, journal, changed } = await setup(f.auth);
    await write(journal('guest'), 'oração do visitante');
    await manager.start();
    expect(useAuthStore.getState().status).toBe('guest');

    await manager.completeSignIn(googleSession(A));
    expect(await owners.getActiveOwner()).toEqual({ id: A, kind: 'account' });
    expect(changed).toEqual([A]);
    expect(useAuthStore.getState()).toMatchObject({
      status: 'signedIn',
      account: { userId: A, provider: 'google', email: 'maria@example.test', name: 'Maria Souza' },
    });
    // os dados do visitante continuam no aparelho, sob o visitante (importação só na 6.5)
    expect((await journal('guest').list()).map((e) => e.body)).toEqual(['oração do visitante']);
    expect(await journal(A).list()).toHaveLength(0);

    // o evento SIGNED_IN que chega depois só confirma (não troca de novo)
    f.emit('SIGNED_IN', googleSession(A));
    await flush();
    expect(changed).toEqual([A]);
    manager.stop();
  });

  it('reabrir o app com a sessão do Google guardada restaura a conta', async () => {
    const f = fakeAuth({ session: googleSession(A) });
    const { manager, owners } = await setup(f.auth, { id: A, kind: 'account' });
    await manager.start();
    expect(useAuthStore.getState()).toMatchObject({
      status: 'signedIn',
      account: { userId: A, provider: 'google', name: 'Maria Souza' },
    });
    expect((await owners.getActiveOwner()).id).toBe(A);
    manager.stop();
  });

  it('sair chama o passo extra do provedor (esquecer a conta do Google), mesmo se ele falhar', async () => {
    const f = fakeAuth({ session: googleSession(A) });
    const after = jest.fn(async () => Promise.reject(new Error('sem conta em cache')));
    const { manager, owners } = await setup(f.auth, undefined, after);
    await manager.start();
    expect(await useAuthStore.getState().signOut?.()).toEqual({ revokedOnServer: true });
    expect(after).toHaveBeenCalledTimes(1);
    expect((await owners.getActiveOwner()).id).toBe('guest');
    manager.stop();
  });

  it('nome do provedor é opcional', async () => {
    const f = fakeAuth({ session: sessionFor(A, 'email') });
    const { manager } = await setup(f.auth);
    await manager.start();
    expect(useAuthStore.getState().account?.name).toBeNull();
    manager.stop();
  });
});
