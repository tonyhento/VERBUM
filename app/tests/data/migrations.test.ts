/**
 * @jest-environment node
 */
// eslint-disable-next-line import/no-unresolved
import { DatabaseSync } from 'node:sqlite';

import { LATEST_USER_DB_VERSION, migrations } from '@/database/migrations';

describe('migrações do banco do usuário', () => {
  it('têm versões únicas e crescentes', () => {
    const versions = migrations.map((m) => m.version);
    expect(versions).toEqual([...versions].sort((a, b) => a - b));
    expect(new Set(versions).size).toBe(versions.length);
    expect(LATEST_USER_DB_VERSION).toBe(versions[versions.length - 1]);
  });

  it('executam em um banco vazio e podem rodar de novo sem erro', () => {
    const db = new DatabaseSync(':memory:');
    for (const m of migrations) db.exec(m.sql);
    for (const m of migrations) db.exec(m.sql);
    db.prepare('INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)').run(
      'displayName',
      'Ana',
      'x',
    );
    expect(db.prepare('SELECT value FROM settings WHERE key = ?').get('displayName')).toEqual({
      value: 'Ana',
    });
    db.close();
  });
});
