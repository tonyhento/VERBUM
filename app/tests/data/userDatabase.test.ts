/**
 * @jest-environment node
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { LATEST_USER_DB_VERSION, migrateUserDatabase, migrations } from '@/database/migrations';
import { createOwnerRepository, GUEST_OWNER_ID } from '@/repositories/ownerRepository';
import {
  createOwnerSettingsRepository,
  createSettingsRepository,
} from '@/repositories/settingsRepository';

import { openNodeDatabase } from '../helpers/nodeSqlite';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'verbum-user-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('banco do usuário', () => {
  it('migrações têm versões únicas e crescentes', () => {
    const versions = migrations.map((m) => m.version);
    expect(versions).toEqual([...versions].sort((a, b) => a - b));
    expect(new Set(versions).size).toBe(versions.length);
    expect(LATEST_USER_DB_VERSION).toBe(6);
  });

  it('cria o banco do zero na versão mais recente, com o visitante ativo', async () => {
    const db = openNodeDatabase(join(dir, 'user.db'));
    expect(await migrateUserDatabase(db)).toBe(LATEST_USER_DB_VERSION);
    expect(await db.getFirstAsync('PRAGMA user_version')).toEqual({ user_version: 6 });
    expect(await createOwnerRepository(db).getActiveOwner()).toEqual({
      id: 'guest',
      kind: 'guest',
    });
    // Rodar de novo não faz nada.
    expect(await migrateUserDatabase(db)).toBe(LATEST_USER_DB_VERSION);
    await db.closeAsync();
  });

  it('atualiza um banco v1 levando nome e fonte para o visitante', async () => {
    const db = openNodeDatabase(join(dir, 'user.db'));
    await db.execAsync(migrations[0]!.sql + 'PRAGMA user_version = 1;');
    await createSettingsRepository(db).set('displayName', 'Ana');
    await createSettingsRepository(db).set('readerFontSize', '26');
    await createSettingsRepository(db).set('themePreference', 'light');

    await migrateUserDatabase(db);

    expect(await createOwnerSettingsRepository(db, GUEST_OWNER_ID).getAll()).toEqual({
      displayName: 'Ana',
      readerFontSize: '26',
    });
    const device = await createSettingsRepository(db).getAll();
    expect(device).toEqual({ themePreference: 'light', activeOwnerId: 'guest' });
    await db.closeAsync();
  });

  it('isola as preferências de cada identidade', async () => {
    const db = openNodeDatabase(join(dir, 'user.db'));
    await migrateUserDatabase(db);
    const owners = createOwnerRepository(db);
    await createOwnerSettingsRepository(db, 'guest').set('displayName', 'Visitante');
    await owners.activate({ id: 'conta-a', kind: 'account' });
    await createOwnerSettingsRepository(db, 'conta-a').set('displayName', 'Conta A');

    expect(await owners.getActiveOwner()).toEqual({ id: 'conta-a', kind: 'account' });
    expect((await createOwnerSettingsRepository(db, 'guest').getAll()).displayName).toBe(
      'Visitante',
    );
    expect((await createOwnerSettingsRepository(db, 'conta-a').getAll()).displayName).toBe(
      'Conta A',
    );
    expect(await createOwnerSettingsRepository(db, 'conta-b').getAll()).toEqual({});
    await owners.activate({ id: 'guest', kind: 'guest' });
    expect((await owners.getActiveOwner()).id).toBe('guest');
    expect(await owners.list()).toHaveLength(2);
    await db.closeAsync();
  });

  it('persiste os dados depois de fechar e reabrir o arquivo', async () => {
    const file = join(dir, 'user.db');
    const first = openNodeDatabase(file);
    await migrateUserDatabase(first);
    await createOwnerSettingsRepository(first, 'guest').set('displayName', 'Hentony');
    await createSettingsRepository(first).set('themePreference', 'system');
    await first.closeAsync();

    const second = openNodeDatabase(file);
    await migrateUserDatabase(second);
    expect((await createOwnerSettingsRepository(second, 'guest').getAll()).displayName).toBe(
      'Hentony',
    );
    expect((await createSettingsRepository(second).getAll()).themePreference).toBe('system');
    await second.closeAsync();
  });

  it('desfaz a migração inteira se uma instrução falhar', async () => {
    const db = openNodeDatabase(join(dir, 'user.db'));
    await expect(
      db.withExclusiveTransactionAsync(async (tx) => {
        await tx.execAsync('CREATE TABLE temporaria (id INTEGER);');
        await tx.execAsync('ISTO NÃO É SQL;');
      }),
    ).rejects.toThrow();
    expect(
      await db.getFirstAsync("SELECT name FROM sqlite_master WHERE name = 'temporaria'"),
    ).toBeNull();
    await db.closeAsync();
  });
});
