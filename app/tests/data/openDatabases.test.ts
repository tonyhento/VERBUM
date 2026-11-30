/**
 * @jest-environment node
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { openNodeDatabase } from '../helpers/nodeSqlite';

const mockAsset = resolve(__dirname, '../../assets/db/bible-blivre-2018.db');
const mockDir = mkdtempSync(join(tmpdir(), 'verbum-open-'));
const mockImports: { forceOverwrite?: boolean }[] = [];

// Simula o expo-sqlite: "importar o asset" = copiar o arquivo empacotado.
jest.mock('expo-sqlite', () => {
  const fs = jest.requireActual<typeof import('node:fs')>('node:fs');
  const path = jest.requireActual<typeof import('node:path')>('node:path');
  const { openNodeDatabase: open } =
    jest.requireActual<typeof import('../helpers/nodeSqlite')>('../helpers/nodeSqlite');
  return {
    importDatabaseFromAssetAsync: jest.fn(
      async (name: string, source: { forceOverwrite?: boolean }) => {
        mockImports.push(source);
        const target = path.join(mockDir, name);
        if (!fs.existsSync(target) || source.forceOverwrite) fs.copyFileSync(mockAsset, target);
      },
    ),
    openDatabaseAsync: jest.fn(async (name: string) => open(path.join(mockDir, name))),
  };
});

// eslint-disable-next-line import/first
import { BIBLE_DB_BUILD_ID, BIBLE_DB_NAME, openBibleDatabase } from '@/database/bibleDatabase';
// eslint-disable-next-line import/first
import { openUserDatabase } from '@/database/userDatabase';

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));
beforeEach(() => {
  mockImports.length = 0;
});

describe('abertura dos bancos no app', () => {
  it('abre o banco bíblico empacotado em modo somente leitura', async () => {
    const db = await openBibleDatabase();
    expect(await db.getFirstAsync("SELECT value FROM meta WHERE key = 'build_id'")).toEqual({
      value: BIBLE_DB_BUILD_ID,
    });
    await expect(db.execAsync('DELETE FROM verses WHERE id = 1')).rejects.toThrow();
    await db.closeAsync();
    expect(mockImports).toEqual([{ assetId: 1 }]);
  });

  it('recopia o banco quando a cópia do aparelho é de outra versão', async () => {
    const stale = openNodeDatabase(join(mockDir, BIBLE_DB_NAME));
    await stale.execAsync(
      "PRAGMA query_only = OFF; UPDATE meta SET value = 'antigo' WHERE key = 'build_id';",
    );
    await stale.closeAsync();

    const db = await openBibleDatabase();
    expect(mockImports).toEqual([{ assetId: 1 }, { assetId: 1, forceOverwrite: true }]);
    expect(await db.getFirstAsync("SELECT value FROM meta WHERE key = 'build_id'")).toEqual({
      value: BIBLE_DB_BUILD_ID,
    });
    await db.closeAsync();
  });

  it('abre o banco do usuário separado do bíblico e aplica as migrações', async () => {
    const db = await openUserDatabase();
    expect(await db.getFirstAsync('PRAGMA user_version')).toEqual({ user_version: 5 });
    expect(
      await db.getFirstAsync("SELECT name FROM sqlite_master WHERE name = 'verses'"),
    ).toBeNull();
    await db.closeAsync();
  });
});
