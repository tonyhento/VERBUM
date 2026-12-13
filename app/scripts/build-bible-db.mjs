// Gera o banco bíblico somente leitura do app e o relatório de validação.
//
//   Saídas:  assets/db/bible-blivre-2018.db
//            src/database/bible-db-manifest.json
//            scripts/reports/bible-validation-report.md (+ .json)
//
// Uso (na pasta app/):  npm run build:bible
// Requer Node.js 22.13+ (módulo node:sqlite).
//
// Regras:
// - O texto bíblico é copiado byte a byte da fonte; as únicas mudanças são as
//   correções registradas em data/errata-verbum-2026-12.json (D-068), aplicadas
//   uma a uma e gravadas em text_changes. A busca usa uma cópia normalizada
//   apenas no índice FTS.
// - Qualquer falha de validação interrompe a geração (código de saída 1).
//
// Fonte atual: prototype/dist/bible.js (Bíblia Livre, fev/2018, já com a errata
// do VERBUM). A comparação integral com o arquivo oficial do eBible e a
// confirmação da licença continuam PENDENTES (D-003, D-019).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const repo = resolve(root, '..');
const paths = {
  source: resolve(repo, 'prototype/dist/bible.js'),
  errata: resolve(here, 'data/errata-blivre-2018.json'),
  buildErrata: resolve(here, 'data/errata-verbum-2026-12.json'),
  books: resolve(root, 'src/features/bible/books.json'),
  target: resolve(root, 'assets/db/bible-blivre-2018.db'),
  manifest: resolve(root, 'src/database/bible-db-manifest.json'),
  reportMd: resolve(here, 'reports/bible-validation-report.md'),
  reportJson: resolve(here, 'reports/bible-validation-report.json'),
};

const EXPECTED = { books: 66, chapters: 1189, verses: 31102 };
const SCHEMA_VERSION = 2;

/** Identificadores especiais usados pelo protótipo para três capítulos. */
const LEGACY_PASSAGE_IDS = { salmo23: 'PSA.23', joao1: 'JHN.1', mateus6: 'MAT.6' };

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const rel = (p) => relative(repo, p).replaceAll('\\', '/');
const normalize = (s) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, '');

/** Remove os colchetes editoriais, mantendo o conteúdo interno (regra A-12). */
function stripEditorialBrackets(text) {
  return text.replace(/\[([^[\]\r\n]+)\]/g, '$1');
}

/**
 * Procura chaves repetidas em um literal JSON. JSON.parse e o motor JavaScript
 * descartam silenciosamente a primeira ocorrência de uma chave duplicada; este
 * leitor percorre o texto e registra o caminho de cada repetição.
 */
function findDuplicateKeys(text, start) {
  const duplicates = [];
  const stack = []; // { keys:Set, path:string[], expectingKey:boolean, lastKey }
  let i = start;
  const path = () => stack.map((f) => f.lastKey).filter((k) => k !== undefined);
  for (; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      let j = i + 1;
      let value = '';
      while (text[j] !== '"') {
        if (text[j] === '\\') {
          value += text[j] + text[j + 1];
          j += 2;
        } else value += text[j++];
      }
      const top = stack[stack.length - 1];
      if (top?.type === 'object' && top.expectingKey) {
        if (top.keys.has(value)) duplicates.push([...path(), value].join(' › '));
        top.keys.add(value);
        top.lastKey = value;
        top.expectingKey = false;
      }
      i = j;
    } else if (ch === '{') {
      stack.push({ type: 'object', keys: new Set(), expectingKey: true, lastKey: undefined });
    } else if (ch === '[') {
      stack.push({ type: 'array' });
    } else if (ch === '}' || ch === ']') {
      stack.pop();
      if (stack.length === 0) break;
    } else if (ch === ',') {
      const top = stack[stack.length - 1];
      if (top?.type === 'object') top.expectingKey = true;
    }
  }
  return duplicates;
}

// ---------------------------------------------------------------------------
// 1. Leitura da fonte
// ---------------------------------------------------------------------------
const raw = readFileSync(paths.source, 'utf8');
const books = JSON.parse(readFileSync(paths.books, 'utf8'));
const errataRaw = readFileSync(paths.errata);
const errata = JSON.parse(errataRaw.toString('utf8'));
const buildErrataRaw = readFileSync(paths.buildErrata);
const buildErrata = JSON.parse(buildErrataRaw.toString('utf8'));

const context = {};
vm.createContext(context);
vm.runInContext(`${raw};this.bibleBooks=bibleBooks;this.bibleText=bibleText;`, context);
const { bibleBooks, bibleText } = context;

const checks = [];
const failures = [];
function check(id, description, ok, detail = '') {
  checks.push({ id, description, ok, detail });
  if (!ok) failures.push(`${id}: ${description}${detail ? ` — ${detail}` : ''}`);
}

// ---------------------------------------------------------------------------
// 2. Validação estrutural
// ---------------------------------------------------------------------------
const duplicateKeys = findDuplicateKeys(raw, raw.indexOf('{', raw.indexOf('bibleText')));
check(
  'V01',
  'Sem chaves duplicadas no texto-fonte (livro, capítulo ou versículo)',
  duplicateKeys.length === 0,
  duplicateKeys.slice(0, 10).join('; '),
);

check(
  'V02',
  `Fonte com ${EXPECTED.books} livros na lista`,
  bibleBooks.length === EXPECTED.books,
  `${bibleBooks.length}`,
);
check(
  'V03',
  `Texto com ${EXPECTED.books} livros`,
  Object.keys(bibleText).length === EXPECTED.books,
  `${Object.keys(bibleText).length}`,
);

const orderProblems = books
  .filter((b, i) => bibleBooks[i]?.code !== b.prototypeCode)
  .map((b) => b.code);
check(
  'V04',
  'Ordem canônica dos livros igual à da fonte (Gênesis → Apocalipse)',
  orderProblems.length === 0,
  orderProblems.join(', '),
);

const usfmCodes = new Set(books.map((b) => b.code));
check('V05', 'Códigos USFM únicos', usfmCodes.size === books.length);

const verses = [];
const chapterRows = [];
const chapterProblems = [];
const verseSequenceProblems = [];
const emptyVerses = [];
const seenRefs = new Set();
const duplicateRefs = [];

for (const book of books) {
  const chapters = bibleText[book.prototypeCode];
  if (!chapters) {
    chapterProblems.push(`${book.code}: ausente`);
    continue;
  }
  const chapterNumbers = Object.keys(chapters).map(Number);
  if (chapterNumbers.length !== book.chapters) {
    chapterProblems.push(
      `${book.code}: ${chapterNumbers.length} capítulos (esperado ${book.chapters})`,
    );
  }
  chapterNumbers.forEach((chapter, ci) => {
    if (chapter !== ci + 1)
      chapterProblems.push(`${book.code}: capítulo ${chapter} na posição ${ci + 1}`);
    const entries = Object.entries(chapters[chapter]);
    const firstId = verses.length + 1;
    entries.forEach(([number, text], vi) => {
      const verse = Number(number);
      if (verse !== vi + 1)
        verseSequenceProblems.push(`${book.code} ${chapter}:${verse} na posição ${vi + 1}`);
      if (typeof text !== 'string' || text.trim() === '')
        emptyVerses.push(`${book.code} ${chapter}:${verse}`);
      const ref = `${book.code}.${chapter}.${verse}`;
      if (seenRefs.has(ref)) duplicateRefs.push(ref);
      seenRefs.add(ref);
      verses.push({ id: verses.length + 1, book: book.code, chapter, verse, text });
    });
    chapterRows.push({ book: book.code, chapter, verseCount: entries.length, firstId });
  });
}
const chapterTotal = chapterRows.length;

check(
  'V06',
  `${EXPECTED.chapters} capítulos e contagem por livro conforme o cânon`,
  chapterTotal === EXPECTED.chapters && chapterProblems.length === 0,
  [`${chapterTotal} capítulos`, ...chapterProblems.slice(0, 10)].join('; '),
);
check(
  'V07',
  `${EXPECTED.verses} versículos`,
  verses.length === EXPECTED.verses,
  `${verses.length}`,
);
check(
  'V08',
  'Sequência contínua de versículos em todos os capítulos',
  verseSequenceProblems.length === 0,
  verseSequenceProblems.slice(0, 10).join('; '),
);
check(
  'V09',
  'Nenhum versículo vazio',
  emptyVerses.length === 0,
  emptyVerses.slice(0, 10).join('; '),
);
check(
  'V10',
  'Nenhuma referência canônica duplicada após a normalização',
  duplicateRefs.length === 0,
  duplicateRefs.slice(0, 10).join('; '),
);

const bracketed = verses.filter((v) => /\[|\]/.test(v.text)).length;
const unbalanced = verses.filter(
  (v) => (v.text.match(/\[/g) ?? []).length !== (v.text.match(/\]/g) ?? []).length,
);
check(
  'V11',
  'Colchetes editoriais balanceados',
  unbalanced.length === 0,
  unbalanced
    .slice(0, 5)
    .map((v) => `${v.book} ${v.chapter}:${v.verse}`)
    .join('; '),
);

// Correções do VERBUM aplicadas aqui (D-068): o "antes" tem de aparecer uma única
// vez no versículo; qualquer outra situação interrompe a geração.
const verseByRef = new Map(verses.map((v) => [`${v.book}.${v.chapter}.${v.verse}`, v]));
const buildErrataProblems = [];
for (const c of buildErrata.changes) {
  const v = verseByRef.get(c.ref);
  const count = v ? v.text.split(c.before).length - 1 : 0;
  if (count !== 1) {
    buildErrataProblems.push(`${c.ref} (${count}× "${c.before}")`);
    continue;
  }
  v.text = v.text.replace(c.before, () => c.after);
}
check(
  'V13',
  `Correções do VERBUM (D-068) aplicadas: ${buildErrata.changes.length}`,
  buildErrataProblems.length === 0,
  buildErrataProblems.slice(0, 10).join('; '),
);

// Errata: cada texto "depois" precisa estar no versículo atual.
const textByRef = new Map(verses.map((v) => [`${v.book}.${v.chapter}.${v.verse}`, v.text]));
const allChanges = [...errata.previousChanges, ...errata.changes, ...buildErrata.changes];
const unmatchedErrata = allChanges.filter((c) => !textByRef.get(c.ref)?.includes(c.after));
check(
  'V12',
  'Todas as correções da errata estão presentes no texto',
  unmatchedErrata.length === 0,
  unmatchedErrata
    .slice(0, 10)
    .map((c) => c.ref)
    .join('; '),
);

// Aliases: resolução explícita de ambiguidades (ex.: "jo" × "jó").
const aliasRows = [];
const takenExact = new Map();
for (const b of books) {
  for (const alias of b.aliases) {
    const key = alias.toLocaleLowerCase('pt-BR');
    if (takenExact.has(key) && takenExact.get(key) !== b.code) {
      failures.push(`Alias exato repetido: ${key}`);
    }
    takenExact.set(key, b.code);
  }
}
const takenNormalized = new Map();
for (const [alias, code] of takenExact) {
  aliasRows.push({ alias, book: code, kind: 'exato' });
}
for (const [alias, code] of takenExact) {
  const n = normalize(alias);
  if (!takenExact.has(n) && !takenNormalized.has(n)) {
    takenNormalized.set(n, code);
    aliasRows.push({ alias: n, book: code, kind: 'sem acento' });
  }
}
// Ambiguidades naturais: formas sem acento que serviriam a mais de um livro.
const candidates = new Map();
for (const b of books) {
  for (const form of [b.name, b.abbrev, b.prototypeAlias ?? '', ...b.aliases]) {
    if (!form) continue;
    const n = normalize(form);
    if (!candidates.has(n)) candidates.set(n, new Set());
    candidates.get(n).add(b.code);
  }
}
const ambiguities = [...candidates]
  .filter(([, set]) => set.size > 1)
  .map(([alias, set]) => ({
    alias,
    books: [...set],
    resolvedTo: takenExact.get(alias) ?? takenNormalized.get(alias) ?? null,
  }));
const aliasLookup = new Map(aliasRows.map((r) => [r.alias, r.book]));
check(
  'V13',
  'Ambiguidades de abreviação resolvidas ("jó" → Jó, "jo" → João)',
  aliasLookup.get('jó') === 'JOB' &&
    aliasLookup.get('jo') === 'JHN' &&
    aliasLookup.get('joao') === 'JHN',
  ambiguities.map((a) => `${a.alias}: ${a.books.join('/')} → ${a.resolvedTo}`).join('; '),
);

if (failures.length) {
  console.error('Validação falhou:\n- ' + failures.join('\n- '));
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 3. Construção do banco
// ---------------------------------------------------------------------------
mkdirSync(dirname(paths.target), { recursive: true });
if (existsSync(paths.target)) rmSync(paths.target);
const db = new DatabaseSync(paths.target);
db.exec(`
  PRAGMA journal_mode = DELETE;
  PRAGMA user_version = ${SCHEMA_VERSION};
  CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE books (
    code TEXT PRIMARY KEY,
    ordinal INTEGER NOT NULL UNIQUE,
    name TEXT NOT NULL,
    abbrev TEXT NOT NULL,
    testament TEXT NOT NULL CHECK (testament IN ('OT','NT')),
    chapters INTEGER NOT NULL,
    legacy_code TEXT NOT NULL UNIQUE
  );
  CREATE TABLE book_aliases (
    alias TEXT PRIMARY KEY,
    book TEXT NOT NULL REFERENCES books(code),
    kind TEXT NOT NULL CHECK (kind IN ('exato','sem acento'))
  ) WITHOUT ROWID;
  CREATE TABLE chapters (
    book TEXT NOT NULL REFERENCES books(code),
    chapter INTEGER NOT NULL,
    verse_count INTEGER NOT NULL,
    first_verse_id INTEGER NOT NULL,
    PRIMARY KEY (book, chapter)
  ) WITHOUT ROWID;
  CREATE TABLE verses (
    id INTEGER PRIMARY KEY,
    book TEXT NOT NULL REFERENCES books(code),
    chapter INTEGER NOT NULL,
    verse INTEGER NOT NULL,
    text TEXT NOT NULL,
    UNIQUE (book, chapter, verse)
  );
  CREATE TABLE legacy_ids (
    legacy_id TEXT PRIMARY KEY,
    canonical TEXT NOT NULL
  ) WITHOUT ROWID;
  CREATE TABLE text_changes (
    id INTEGER PRIMARY KEY,
    ref TEXT NOT NULL,
    before TEXT NOT NULL,
    after TEXT NOT NULL,
    origin TEXT NOT NULL
  );
  CREATE INDEX idx_text_changes_ref ON text_changes(ref);
  CREATE VIRTUAL TABLE verses_fts USING fts5(
    text,
    content = '',
    tokenize = 'unicode61 remove_diacritics 2'
  );
`);

const ins = {
  book: db.prepare('INSERT INTO books VALUES (?, ?, ?, ?, ?, ?, ?)'),
  alias: db.prepare('INSERT INTO book_aliases VALUES (?, ?, ?)'),
  chapter: db.prepare('INSERT INTO chapters VALUES (?, ?, ?, ?)'),
  verse: db.prepare('INSERT INTO verses (id, book, chapter, verse, text) VALUES (?, ?, ?, ?, ?)'),
  fts: db.prepare('INSERT INTO verses_fts (rowid, text) VALUES (?, ?)'),
  legacy: db.prepare('INSERT INTO legacy_ids VALUES (?, ?)'),
  change: db.prepare('INSERT INTO text_changes (ref, before, after, origin) VALUES (?, ?, ?, ?)'),
  meta: db.prepare('INSERT INTO meta VALUES (?, ?)'),
};

db.exec('BEGIN');
for (const b of books)
  ins.book.run(b.code, b.ordinal, b.name, b.abbrev, b.testament, b.chapters, b.prototypeCode);
for (const a of aliasRows) ins.alias.run(a.alias, a.book, a.kind);
for (const c of chapterRows) ins.chapter.run(c.book, c.chapter, c.verseCount, c.firstId);
for (const v of verses) {
  ins.verse.run(v.id, v.book, v.chapter, v.verse, v.text);
  ins.fts.run(v.id, stripEditorialBrackets(v.text).toLowerCase());
}
for (const [legacyId, canonical] of Object.entries(LEGACY_PASSAGE_IDS))
  ins.legacy.run(legacyId, canonical);
for (const c of errata.previousChanges)
  ins.change.run(c.ref, c.before, c.after, 'VERBUM (anterior)');
for (const c of errata.changes) ins.change.run(c.ref, c.before, c.after, 'VERBUM errata 2026');
for (const c of buildErrata.changes)
  ins.change.run(c.ref, c.before, c.after, `VERBUM D-068 · ${c.category}`);

const sourceSha = sha256(raw);
const errataSha = sha256(Buffer.concat([errataRaw, buildErrataRaw]));
const booksSha = sha256(readFileSync(paths.books));
const buildId = sha256(`${SCHEMA_VERSION}:${sourceSha}:${errataSha}:${booksSha}`).slice(0, 16);
const meta = {
  schema_version: String(SCHEMA_VERSION),
  build_id: buildId,
  translation_id: 'BLIVRE-2018',
  translation_name: 'Bíblia Livre',
  translation_edition: 'fevereiro de 2018',
  copyright: 'Diego Santos, Mario Sérgio e Marco Teles',
  origin: 'eBible.org, identificador porbr2018 (via protótipo do VERBUM)',
  source_file: rel(paths.source),
  source_sha256: sourceSha,
  errata_file: rel(paths.errata),
  errata_sha256: errataSha,
  license_status: 'pendente de confirmação (D-019)',
  official_comparison: 'pendente (D-003)',
  errata_changes: String(allChanges.length),
  books: String(books.length),
  chapters: String(chapterTotal),
  verses: String(verses.length),
};
for (const [k, v] of Object.entries(meta)) ins.meta.run(k, v);
db.exec('COMMIT');
db.exec("INSERT INTO verses_fts(verses_fts) VALUES('optimize'); VACUUM;");

// ---------------------------------------------------------------------------
// 4. Verificação do arquivo gerado (lendo de volta do SQLite)
// ---------------------------------------------------------------------------
const get = (sql, ...p) => db.prepare(sql).get(...p);
const roundTripMismatch = verses.filter(
  (v) => get('SELECT text FROM verses WHERE id = ?', v.id).text !== v.text,
).length;
check(
  'V14',
  'Texto gravado idêntico à fonte, byte a byte (31.102 comparações)',
  roundTripMismatch === 0,
  `${roundTripMismatch} diferenças`,
);
check('V15', 'integrity_check do SQLite', get('PRAGMA integrity_check').integrity_check === 'ok');
const ftsWithAccent = get("SELECT count(*) n FROM verses_fts WHERE verses_fts MATCH 'graça'").n;
const ftsWithoutAccent = get("SELECT count(*) n FROM verses_fts WHERE verses_fts MATCH 'graca'").n;
check(
  'V16',
  'Busca FTS5 encontra o mesmo resultado com e sem acento ("graça" = "graca")',
  ftsWithAccent > 0 && ftsWithAccent === ftsWithoutAccent,
  `${ftsWithAccent} / ${ftsWithoutAccent} versículos`,
);
const ftsBracket = get(
  `SELECT count(*) n FROM verses_fts WHERE verses_fts MATCH '"seja com todos"'`,
).n;
check(
  'V17',
  'Busca ignora colchetes editoriais (frase "seja com todos")',
  ftsBracket > 0,
  `${ftsBracket} versículos`,
);
const indexes = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'index'")
  .all()
  .map((r) => r.name);
check(
  'V18',
  'Índices de consulta criados (livro/capítulo/versículo, aliases, errata)',
  indexes.some((n) => n.startsWith('sqlite_autoindex_verses')) &&
    indexes.includes('idx_text_changes_ref'),
  indexes.join(', '),
);
db.close();

if (failures.length) {
  rmSync(paths.target);
  console.error('Verificação do banco falhou:\n- ' + failures.join('\n- '));
  process.exit(1);
}

const dbBytes = readFileSync(paths.target);
const dbSha = sha256(dbBytes);
const manifest = {
  fileName: 'bible-blivre-2018.db',
  buildId,
  schemaVersion: SCHEMA_VERSION,
  sha256: dbSha,
  books: books.length,
  chapters: chapterTotal,
  verses: verses.length,
};
writeFileSync(paths.manifest, JSON.stringify(manifest, null, 2) + '\n');

// ---------------------------------------------------------------------------
// 5. Relatório de validação
// ---------------------------------------------------------------------------
const report = {
  generatedOn: new Date().toISOString().slice(0, 10),
  generator: rel(fileURLToPath(import.meta.url)),
  source: {
    file: rel(paths.source),
    sha256: sourceSha,
    origin: meta.origin,
    edition: meta.translation_edition,
  },
  errata: { file: rel(paths.errata), sha256: errataSha, changes: allChanges.length },
  output: {
    file: rel(paths.target),
    sha256: dbSha,
    bytes: dbBytes.length,
    buildId,
    schemaVersion: SCHEMA_VERSION,
  },
  counts: {
    books: books.length,
    oldTestament: books.filter((b) => b.testament === 'OT').length,
    newTestament: books.filter((b) => b.testament === 'NT').length,
    chapters: chapterTotal,
    verses: verses.length,
    versesWithEditorialBrackets: bracketed,
  },
  normalizedBookCodes: books
    .filter((b) => b.code !== b.prototypeCode)
    .map((b) => ({ from: b.prototypeCode, to: b.code, name: b.name })),
  legacyPassageIds: LEGACY_PASSAGE_IDS,
  ambiguities,
  checks,
  pendingBeforePublication: [
    'Comparação integral com o arquivo oficial da Bíblia Livre no eBible.org (D-003).',
    'Confirmação da licença aplicável à edição usada — CC BY 3.0 BR × 4.0 (D-019).',
    'Revisão humana das correções da errata que reconstroem trechos (D-018).',
  ],
};
mkdirSync(dirname(paths.reportJson), { recursive: true });
writeFileSync(paths.reportJson, JSON.stringify(report, null, 2) + '\n');

const fmt = (n) => n.toLocaleString('pt-BR');
const md = `# Relatório de validação — banco bíblico

Gerado em ${report.generatedOn} por \`${report.generator}\`. **Não edite à mão**: rode \`npm run build:bible\`.

## Origem e integridade

| Item | Valor |
| --- | --- |
| Tradução | Bíblia Livre (BLIVRE), ${meta.translation_edition} |
| Origem | ${meta.origin} |
| Arquivo-fonte | \`${report.source.file}\` |
| SHA-256 da fonte | \`${sourceSha}\` |
| Errata | \`${report.errata.file}\` — ${allChanges.length} correções — SHA-256 \`${errataSha}\` |
| Banco gerado | \`${report.output.file}\` (${fmt(dbBytes.length)} bytes) |
| SHA-256 do banco | \`${dbSha}\` |
| Build ID / esquema | \`${buildId}\` / ${SCHEMA_VERSION} |

## Contagens

| Livros | AT | NT | Capítulos | Versículos | Versículos com colchetes editoriais |
| --- | --- | --- | --- | --- | --- |
| ${report.counts.books} | ${report.counts.oldTestament} | ${report.counts.newTestament} | ${fmt(chapterTotal)} | ${fmt(verses.length)} | ${fmt(bracketed)} |

## Verificações

| ID | Verificação | Resultado | Detalhe |
| --- | --- | --- | --- |
${checks.map((c) => `| ${c.id} | ${c.description} | ${c.ok ? '✅ aprovado' : '❌ falhou'} | ${c.detail || '—'} |`).join('\n')}

## Identificadores

Códigos normalizados para USFM (o código anterior fica em \`books.legacy_code\`):

| Protótipo | USFM | Livro |
| --- | --- | --- |
${report.normalizedBookCodes.map((c) => `| ${c.from} | ${c.to} | ${c.name} |`).join('\n')}

Identificadores especiais do protótipo (\`legacy_ids\`): ${Object.entries(LEGACY_PASSAGE_IDS)
  .map(([k, v]) => `\`${k}\` → \`${v}\``)
  .join(', ')}.

## Ambiguidades de busca resolvidas

| Forma digitada (sem acento) | Livros possíveis | Resolvido para |
| --- | --- | --- |
${ambiguities.map((a) => `| \`${a.alias}\` | ${a.books.join(', ')} | ${a.resolvedTo ?? '—'} |`).join('\n')}

Regra: a forma exata digitada tem prioridade (\`jó\` → Jó); sem acento, \`jo\` → João (forma mais usada). Para Jó sem acento, use \`job\`.

## Pendências obrigatórias antes da publicação

${report.pendingBeforePublication.map((p) => `- ${p}`).join('\n')}
`;
writeFileSync(paths.reportMd, md);

console.log(`Banco gerado: ${rel(paths.target)} (${fmt(dbBytes.length)} bytes)`);
console.log(`  ${books.length} livros · ${chapterTotal} capítulos · ${verses.length} versículos`);
console.log(`  ${checks.length} verificações aprovadas · build ${buildId} · sha256 ${dbSha}`);
console.log(`  Relatório: ${rel(paths.reportMd)}`);
