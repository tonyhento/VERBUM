/**
 * @jest-environment node
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
// eslint-disable-next-line import/no-unresolved
import { DatabaseSync } from 'node:sqlite';

import manifest from '@/database/bible-db-manifest.json';
import { BOOKS } from '@/features/bible/books';

const root = resolve(__dirname, '../..');
const dbPath = resolve(root, 'assets/db', manifest.fileName);
const db = new DatabaseSync(dbPath, { readOnly: true });
const errata = JSON.parse(
  readFileSync(resolve(root, 'scripts/data/errata-blivre-2018.json'), 'utf8'),
) as {
  changes: { ref: string; before: string; after: string }[];
  previousChanges: { ref: string; after: string }[];
};

afterAll(() => db.close());

const one = <T>(sql: string, ...params: (string | number)[]) => db.prepare(sql).get(...params) as T;

describe('banco bíblico empacotado (bible-blivre-2018.db)', () => {
  it('confere com o manifesto (arquivo não foi alterado à mão)', () => {
    const sha = createHash('sha256').update(readFileSync(dbPath)).digest('hex');
    expect(sha).toBe(manifest.sha256);
    expect(one<{ value: string }>("SELECT value FROM meta WHERE key='build_id'").value).toBe(
      manifest.buildId,
    );
  });

  it('tem 66 livros, 1.189 capítulos e 31.102 versículos (T-CON-01)', () => {
    expect(one<{ n: number }>('SELECT count(*) n FROM books').n).toBe(66);
    expect(
      one<{ n: number }>('SELECT count(*) n FROM (SELECT DISTINCT book, chapter FROM verses)').n,
    ).toBe(1189);
    expect(one<{ n: number }>('SELECT count(*) n FROM verses').n).toBe(31102);
    expect(one<{ n: number }>("SELECT count(*) n FROM verses WHERE trim(text) = ''").n).toBe(0);
  });

  it('usa os mesmos livros, na mesma ordem, que books.json', () => {
    const rows = db.prepare('SELECT code, chapters FROM books ORDER BY ordinal').all() as {
      code: string;
      chapters: number;
    }[];
    expect(rows.map((r) => r.code)).toEqual(BOOKS.map((b) => b.code));
    expect(rows.map((r) => r.chapters)).toEqual(BOOKS.map((b) => b.chapters));
  });

  it('tem numeração contínua de versículos em todos os capítulos', () => {
    const gaps = one<{ n: number }>(
      'SELECT count(*) n FROM (SELECT book, chapter, max(verse) mx, count(*) c FROM verses GROUP BY book, chapter) WHERE mx <> c',
    );
    expect(gaps.n).toBe(0);
  });

  it('contém os versículos esperados', () => {
    const verse = (book: string, c: number, v: number) =>
      one<{ text: string }>(
        'SELECT text FROM verses WHERE book=? AND chapter=? AND verse=?',
        book,
        c,
        v,
      ).text;
    expect(verse('GEN', 41, 1)).toBe(
      'E aconteceu que passados dois anos teve Faraó um sonho: Parecia-lhe que estava junto ao rio;',
    );
    expect(verse('JHN', 3, 16)).toMatch(/^Porque Deus amou ao mundo de tal maneira/);
    expect(verse('REV', 6, 1)).toContain('Cordeiro');
  });

  it('busca por palavra sem acento e ignora colchetes (FTS5)', () => {
    const hit = one<{ n: number }>(
      "SELECT count(*) n FROM verses_fts WHERE verses_fts MATCH 'graca'",
    );
    expect(hit.n).toBeGreaterThan(100);
    const bracketed = one<{ n: number }>(
      'SELECT count(*) n FROM verses_fts WHERE verses_fts MATCH \'"seja com todos"\'',
    );
    expect(bracketed.n).toBeGreaterThan(0);
  });

  it('guarda a errata auditável e cada correção está no texto (T-CON-04)', () => {
    const total = errata.changes.length + errata.previousChanges.length;
    expect(errata.changes).toHaveLength(413);
    expect(one<{ n: number }>('SELECT count(*) n FROM text_changes').n).toBe(total);
    for (const change of [...errata.changes, ...errata.previousChanges]) {
      const [book, c, v] = change.ref.split('.');
      const row = one<{ text: string } | undefined>(
        'SELECT text FROM verses WHERE book=? AND chapter=? AND verse=?',
        book!,
        Number(c),
        Number(v),
      );
      expect(row?.text).toContain(change.after);
    }
  });
});
