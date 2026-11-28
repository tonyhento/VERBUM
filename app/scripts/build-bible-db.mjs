// Gera o banco bíblico somente leitura do app: assets/db/bible-blivre-2018.db
//
// Uso (na pasta app/):  npm run build:bible
// Requer Node.js 22.13+ (módulo node:sqlite).
//
// Fonte atual: prototype/dist/bible.js (Bíblia Livre, fev/2018, já com a
// errata do VERBUM). Quando o arquivo oficial do eBible for obtido (D-003),
// este script passa a ler a fonte oficial e aplicar a errata.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const sourcePath = resolve(root, '../prototype/dist/bible.js');
const errataPath = resolve(here, 'data/errata-blivre-2018.json');
const booksPath = resolve(root, 'src/features/bible/books.json');
const targetPath = resolve(root, 'assets/db/bible-blivre-2018.db');
const manifestPath = resolve(root, 'src/database/bible-db-manifest.json');

const EXPECTED = { books: 66, chapters: 1189, verses: 31102 };
const SCHEMA_VERSION = 1;

/** Remove os colchetes editoriais, mantendo o conteúdo interno (regra A-12). */
function stripEditorialBrackets(text) {
  return text.replace(/\[([^[\]\r\n]+)\]/g, '$1');
}

function loadSource() {
  const raw = readFileSync(sourcePath, 'utf8');
  const context = {};
  vm.createContext(context);
  vm.runInContext(`${raw};this.bibleBooks=bibleBooks;this.bibleText=bibleText;`, context);
  return { raw, bibleBooks: context.bibleBooks, bibleText: context.bibleText };
}

function fail(message) {
  console.error(`ERRO: ${message}`);
  process.exit(1);
}

const books = JSON.parse(readFileSync(booksPath, 'utf8'));
const errata = JSON.parse(readFileSync(errataPath, 'utf8'));
const { raw, bibleBooks, bibleText } = loadSource();

// 1. Validação da fonte
if (bibleBooks.length !== EXPECTED.books) fail(`livros: ${bibleBooks.length}`);
const verses = [];
books.forEach((book, index) => {
  const sourceBook = bibleBooks[index];
  if (sourceBook.code !== book.prototypeCode)
    fail(`ordem do livro ${index + 1}: ${sourceBook.code}`);
  const chapters = bibleText[book.prototypeCode];
  const chapterNumbers = Object.keys(chapters).map(Number);
  if (chapterNumbers.length !== book.chapters)
    fail(`${book.code}: ${chapterNumbers.length} capítulos`);
  chapterNumbers.forEach((chapter, ci) => {
    if (chapter !== ci + 1) fail(`${book.code}: capítulo fora de ordem ${chapter}`);
    Object.entries(chapters[chapter]).forEach(([number, text], vi) => {
      const verse = Number(number);
      if (verse !== vi + 1) fail(`${book.code} ${chapter}: versículo fora de ordem ${verse}`);
      if (typeof text !== 'string' || !text.trim()) fail(`${book.code} ${chapter}:${verse} vazio`);
      verses.push({ book: book.code, ordinal: book.ordinal, chapter, verse, text });
    });
  });
});
const chapterTotal = books.reduce((sum, b) => sum + b.chapters, 0);
if (chapterTotal !== EXPECTED.chapters) fail(`capítulos: ${chapterTotal}`);
if (verses.length !== EXPECTED.verses) fail(`versículos: ${verses.length}`);

// 2. Auditoria da errata: o texto "depois" deve estar no versículo atual.
const byRef = new Map(verses.map((v) => [`${v.book}.${v.chapter}.${v.verse}`, v.text]));
const unmatched = [...errata.previousChanges, ...errata.changes].filter(
  (change) => !byRef.get(change.ref)?.includes(change.after),
);

// 3. Construção do banco
mkdirSync(dirname(targetPath), { recursive: true });
if (existsSync(targetPath)) rmSync(targetPath);
const db = new DatabaseSync(targetPath);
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
    aliases TEXT NOT NULL
  );
  CREATE TABLE verses (
    id INTEGER PRIMARY KEY,
    book TEXT NOT NULL REFERENCES books(code),
    chapter INTEGER NOT NULL,
    verse INTEGER NOT NULL,
    text TEXT NOT NULL,
    UNIQUE (book, chapter, verse)
  );
  CREATE TABLE text_changes (
    id INTEGER PRIMARY KEY,
    ref TEXT NOT NULL,
    before TEXT NOT NULL,
    after TEXT NOT NULL,
    origin TEXT NOT NULL
  );
  CREATE VIRTUAL TABLE verses_fts USING fts5(
    text,
    content = '',
    tokenize = 'unicode61 remove_diacritics 2'
  );
`);

const insertBook = db.prepare('INSERT INTO books VALUES (?, ?, ?, ?, ?, ?, ?)');
const insertVerse = db.prepare(
  'INSERT INTO verses (id, book, chapter, verse, text) VALUES (?, ?, ?, ?, ?)',
);
const insertFts = db.prepare('INSERT INTO verses_fts (rowid, text) VALUES (?, ?)');
const insertChange = db.prepare(
  'INSERT INTO text_changes (ref, before, after, origin) VALUES (?, ?, ?, ?)',
);
const insertMeta = db.prepare('INSERT INTO meta VALUES (?, ?)');

db.exec('BEGIN');
for (const b of books) {
  insertBook.run(b.code, b.ordinal, b.name, b.abbrev, b.testament, b.chapters, b.aliases.join(','));
}
verses.forEach((v, index) => {
  const id = index + 1;
  insertVerse.run(id, v.book, v.chapter, v.verse, v.text);
  insertFts.run(id, stripEditorialBrackets(v.text).toLowerCase());
});
for (const c of errata.previousChanges)
  insertChange.run(c.ref, c.before, c.after, 'VERBUM (anterior)');
for (const c of errata.changes) insertChange.run(c.ref, c.before, c.after, 'VERBUM errata 2026');

const sourceSha = createHash('sha256').update(raw).digest('hex');
const errataSha = createHash('sha256').update(readFileSync(errataPath)).digest('hex');
const booksSha = createHash('sha256').update(readFileSync(booksPath)).digest('hex');
// Identifica esta geração do banco; o app reimporta o arquivo quando muda.
const buildId = createHash('sha256')
  .update(`${SCHEMA_VERSION}:${sourceSha}:${errataSha}:${booksSha}`)
  .digest('hex')
  .slice(0, 16);
const meta = {
  schema_version: String(SCHEMA_VERSION),
  build_id: buildId,
  translation_id: 'BLIVRE-2018',
  translation_name: 'Bíblia Livre',
  translation_edition: 'fevereiro de 2018',
  copyright: 'Diego Santos, Mario Sérgio e Marco Teles',
  source: 'prototype/dist/bible.js (origem: eBible.org, porbr2018)',
  source_sha256: sourceSha,
  license_status: 'pendente de confirmação (D-019)',
  errata_changes: String(errata.changes.length + errata.previousChanges.length),
  books: String(books.length),
  chapters: String(chapterTotal),
  verses: String(verses.length),
};
for (const [key, value] of Object.entries(meta)) insertMeta.run(key, value);
db.exec('COMMIT');
db.exec("INSERT INTO verses_fts(verses_fts) VALUES('optimize'); VACUUM;");
db.close();

const dbSha = createHash('sha256').update(readFileSync(targetPath)).digest('hex');
const manifest = {
  fileName: 'bible-blivre-2018.db',
  buildId,
  schemaVersion: SCHEMA_VERSION,
  sha256: dbSha,
  books: books.length,
  chapters: chapterTotal,
  verses: verses.length,
};
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Banco gerado: ${targetPath}`);
console.log(`  ${books.length} livros · ${chapterTotal} capítulos · ${verses.length} versículos`);
console.log(`  fonte sha256 ${sourceSha}`);
console.log(`  banco sha256 ${dbSha}`);
console.log(
  `  errata: ${errata.changes.length + errata.previousChanges.length} correções registradas, ${unmatched.length} sem o texto "depois" no versículo atual`,
);
for (const c of unmatched) console.log(`    ${c.ref}: esperado "${c.after}"`);
