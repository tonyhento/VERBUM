/**
 * Utilitários para testes de integração: monta o app com as rotas reais e o
 * expo-sqlite simulado sobre arquivos SQLite reais numa pasta temporária.
 * Use junto com `jest.mock('expo-sqlite', () => mockExpoSqlite(dir))`.
 */
import { resolve } from 'node:path';

export const appDir = resolve(__dirname, '../../src/app');
export const bibleAsset = resolve(__dirname, '../../assets/db/bible-blivre-2018.db');

export function mockExpoSqlite(dir: string, state: { failOpen?: boolean } = {}) {
  const fs = jest.requireActual<typeof import('node:fs')>('node:fs');
  const path = jest.requireActual<typeof import('node:path')>('node:path');
  const { openNodeDatabase } = jest.requireActual<typeof import('./nodeSqlite')>('./nodeSqlite');
  const asset = jest
    .requireActual<typeof import('node:path')>('node:path')
    .resolve(__dirname, '../../assets/db/bible-blivre-2018.db');
  return {
    importDatabaseFromAssetAsync: jest.fn(async (name: string) => {
      const target = path.join(dir, name);
      if (!fs.existsSync(target)) fs.copyFileSync(asset, target);
    }),
    openDatabaseAsync: jest.fn(async (name: string) => {
      if (state.failOpen) throw new Error('disco indisponível (simulado)');
      return openNodeDatabase(path.join(dir, name));
    }),
  };
}
