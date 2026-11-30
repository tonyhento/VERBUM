/**
 * @jest-environment node
 *
 * Confere a fundação remota (Etapa 6.1) contra os arquivos reais:
 *   - toda tabela local está classificada (sincroniza ou fica no aparelho);
 *   - as colunas tipadas no app são exatamente as das migrações do Supabase;
 *   - toda tabela remota tem gatilho de versão, RLS e políticas por auth.uid().
 * A execução das políticas num Postgres de verdade fica em supabase/rls-tests.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { LOCAL_ENTITIES, REMOTE_COLUMNS } from '@/cloud/entities';
import { migrations } from '@/database/migrations';

const SUPABASE_DIR = join(__dirname, '..', '..', '..', 'supabase');
const remoteSql = readdirSync(join(SUPABASE_DIR, 'migrations'))
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(join(SUPABASE_DIR, 'migrations', f), 'utf8'))
  .join('\n');

function remoteTables(): Map<string, string[]> {
  const tables = new Map<string, string[]>();
  const re = /create table public\.(\w+) \(\n([\s\S]*?)\n\);/g;
  for (const m of remoteSql.matchAll(re)) {
    const body = m[2] ?? '';
    const columns = body
      .split('\n')
      .map((line) =>
        /^\s{2}([a-z_]+)\s+(uuid|text|smallint|integer|bigint|boolean|date|timestamptz)\b/.exec(
          line,
        ),
      )
      .filter((x): x is RegExpExecArray => x !== null)
      .map((x) => x[1] as string);
    tables.set(m[1] as string, columns);
  }
  return tables;
}

describe('fundação remota', () => {
  it('toda tabela local está classificada como sincronizável ou local', () => {
    const local = new Set<string>();
    for (const m of migrations) {
      for (const t of m.sql.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)/g))
        local.add(t[1] as string);
    }
    expect([...local].sort()).toEqual(Object.keys(LOCAL_ENTITIES).sort());
  });

  it('dados que ficam só no aparelho: rascunhos, navegação e configurações do aparelho', () => {
    const localOnly = Object.entries(LOCAL_ENTITIES)
      .filter(([, c]) => !c.sync)
      .map(([name]) => name)
      .sort();
    expect(localOnly).toEqual([
      'chapter_visits',
      'journal_drafts',
      'owners',
      'reading_position',
      'settings',
    ]);
  });

  it('as colunas tipadas no app são exatamente as das migrações', () => {
    const tables = remoteTables();
    expect([...tables.keys()].sort()).toEqual(Object.keys(REMOTE_COLUMNS).sort());
    for (const [name, columns] of Object.entries(REMOTE_COLUMNS)) {
      expect({ name, columns: tables.get(name) }).toEqual({ name, columns: [...columns] });
    }
  });

  it('cada tabela sincronizável aponta para uma tabela remota existente', () => {
    const remote = new Set(Object.keys(REMOTE_COLUMNS));
    for (const c of Object.values(LOCAL_ENTITIES)) {
      if (c.sync) expect(remote.has(c.remote)).toBe(true);
    }
  });

  it('o texto bíblico não vai para o servidor (só referências e o trecho citado no Diário)', () => {
    const all = Object.values(REMOTE_COLUMNS).flat();
    expect(all).not.toContain('text');
    expect(all).not.toContain('verse_text');
    expect(all).not.toContain('search_text');
    expect(remoteSql).not.toMatch(/create table public\.(verses|chapters|books)\b/);
  });

  it('a lista de tabelas protegidas nas migrações cobre todas as tabelas remotas', () => {
    const block = /personal_tables text\[\] := array\[([\s\S]*?)\];/.exec(remoteSql)?.[1] ?? '';
    const protectedTables = [...block.matchAll(/'(\w+)'/g)].map((m) => m[1]).sort();
    expect(protectedTables).toEqual(Object.keys(REMOTE_COLUMNS).sort());
    expect(remoteSql).toMatch(/enable row level security/);
    expect(remoteSql).toMatch(/using \(owner_id = \(select auth\.uid\(\)\)\)/);
    expect(remoteSql).toMatch(/revoke all on table public\.%I from anon, authenticated/);
    expect(remoteSql).not.toMatch(/grant [^;]*delete[^;]* to authenticated/i);
    expect(remoteSql).not.toMatch(/to anon\b/);
  });
});
