// Converte a errata documentada no protótipo (prototype/ERRATA-BIBLIA.md) em
// um arquivo estruturado e auditável: scripts/data/errata-blivre-2018.json.
//
// Uso (na pasta app/):  node scripts/extract-errata.mjs
//
// O arquivo gerado registra, para cada correção, a referência canônica, o
// trecho antes e depois. Ele é conferido contra o texto atual em
// build-bible-db.mjs e nos testes.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const source = resolve(root, '../prototype/ERRATA-BIBLIA.md');
const target = resolve(here, 'data/errata-blivre-2018.json');
const books = JSON.parse(readFileSync(resolve(root, 'src/features/bible/books.json'), 'utf8'));
const byName = new Map(books.map((b) => [b.name, b.code]));

const lines = readFileSync(source, 'utf8').split('\n');
const changes = [];
let book = null;
for (const line of lines) {
  const heading = /^### (.+)$/.exec(line);
  if (heading) {
    book = byName.get(heading[1].trim());
    if (!book) throw new Error(`Livro desconhecido na errata: ${heading[1]}`);
    continue;
  }
  const row = /^\| (\d+):(\d+) \| (.+) \| (.+) \|$/.exec(line);
  if (row && book) {
    const [, chapter, verse, before, after] = row;
    changes.push({
      ref: `${book}.${Number(chapter)}.${Number(verse)}`,
      before: before.trim(),
      after: after.trim(),
    });
  }
}

const errata = {
  translation: 'BLIVRE-2018',
  source: 'prototype/ERRATA-BIBLIA.md',
  description:
    'Correções ortográficas e gramaticais aplicadas pelo VERBUM ao texto da Bíblia Livre (fev/2018). ' +
    'O texto do protótipo (prototype/dist/bible.js) já contém estas correções.',
  notRecordedIndividually:
    'Padronização de espaços junto à pontuação e a pronomes entre colchetes em 1.171 versículos (sem registro individual do texto anterior).',
  previousChanges: [{ ref: 'REV.6.1', before: 'Coreiro', after: 'Cordeiro' }],
  changes,
};
writeFileSync(target, JSON.stringify(errata, null, 2) + '\n');
console.log(`${changes.length} correções registradas em ${target}`);
