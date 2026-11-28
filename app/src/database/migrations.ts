/**
 * Migrações do banco do usuário (user.db). Cada migração roda uma única vez,
 * em ordem, dentro de uma transação. Nunca altere uma migração já publicada:
 * crie uma nova.
 */
export interface Migration {
  version: number;
  description: string;
  sql: string;
}

export const migrations: readonly Migration[] = [
  {
    version: 1,
    description: 'Preferências locais (nome, tema, tamanho da fonte do leitor)',
    sql: `
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `,
  },
];

export const LATEST_USER_DB_VERSION = migrations.reduce((max, m) => Math.max(max, m.version), 0);
