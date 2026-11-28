import { importDatabaseFromAssetAsync, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import manifest from './bible-db-manifest.json';

/** Arquivo empacotado com o app (gerado por `npm run build:bible`). */
const BIBLE_ASSET = require('../../assets/db/bible-blivre-2018.db') as number;

export const BIBLE_DB_NAME = manifest.fileName;
export const BIBLE_DB_BUILD_ID = manifest.buildId;

async function readBuildId(db: SQLiteDatabase): Promise<string | null> {
  try {
    const row = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM meta WHERE key = 'build_id'",
    );
    return row?.value ?? null;
  } catch {
    return null;
  }
}

/**
 * Abre o banco bíblico somente leitura. Na primeira execução (ou quando o app
 * traz uma nova geração do banco) copia o arquivo empacotado para o aparelho.
 * O banco do usuário nunca é tocado aqui (D-002).
 */
export async function openBibleDatabase(): Promise<SQLiteDatabase> {
  await importDatabaseFromAssetAsync(BIBLE_DB_NAME, { assetId: BIBLE_ASSET });
  let db = await openDatabaseAsync(BIBLE_DB_NAME);
  if ((await readBuildId(db)) !== BIBLE_DB_BUILD_ID) {
    await db.closeAsync();
    await importDatabaseFromAssetAsync(BIBLE_DB_NAME, {
      assetId: BIBLE_ASSET,
      forceOverwrite: true,
    });
    db = await openDatabaseAsync(BIBLE_DB_NAME);
  }
  await db.execAsync('PRAGMA query_only = ON;');
  return db;
}
