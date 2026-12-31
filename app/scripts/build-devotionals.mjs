// Gera src/content/devotionals.json a partir de prototype/dist/devotionals.js.
//
// Uso (na pasta app/):  node scripts/build-devotionals.mjs
//
// - Copia título, referência e reflexão de cada um dos 30 devocionais SEM
//   alterar o texto (D-038); registra o SHA-256 do arquivo de origem.
// - Não copia texto bíblico: o versículo é lido do SQLite no app.
// - Campos que o protótipo não tem (introdução, tema, pergunta, oração,
//   duração, referências complementares) ficam null e entram em pendingFields.
// - Trecho da Leitura (D-039): versículo central ± 2, limitado ao capítulo,
//   marcado como provisório.
// - Capas: atribuição fixa por devocional, por tema, sem repetir em dias
//   seguidos (inclusive do 30 para o 1). Conferida aqui e nos testes.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const sourcePath = resolve(root, '../prototype/dist/devotionals.js');
const target = resolve(root, 'src/content/devotionals.json');
const bibleDb = resolve(root, 'assets/db/bible-blivre-2018.db');

const CONTENT_VERSION = '2026.11.1';
const CONTEXT = 2;

/** Capa por devocional (ordem do ciclo). Critério: tema de cada título. */
const COVERS = [
  'trigo', 'lamparina', 'porta', 'oliveira', 'caminho', 'ovelhas',
  'emaus', 'livro', 'porta', 'caminho', 'oliveira', 'emaus',
  'caminho', 'sepulcro', 'lamparina', 'ovelhas', 'sepulcro', 'oliveira',
  'lamparina', 'trigo', 'videira', 'emaus', 'aves', 'livro',
  'aves', 'sepulcro', 'videira', 'caminho', 'oliveira', 'porta',
];

const raw = readFileSync(sourcePath, 'utf8');
const sha256 = createHash('sha256').update(raw).digest('hex');
const match = raw.match(/const dailyReadings = (\[[\s\S]*?\n\]);/);
if (!match) throw new Error('dailyReadings não encontrado no protótipo');
const sourceLine = raw.split('\n').find((l) => l.startsWith('// Source:'))?.replace('// Source:', '').trim() ?? null;
const readings = vm.runInNewContext(match[1]);
if (readings.length !== 30) throw new Error(`Esperados 30 devocionais, encontrados ${readings.length}`);
if (COVERS.length !== readings.length) throw new Error('Uma capa por devocional');
COVERS.forEach((c, i) => {
  const next = COVERS[(i + 1) % COVERS.length];
  if (c === next) throw new Error(`Capa repetida em dias seguidos: ${i + 1} e ${((i + 1) % 30) + 1}`);
});

const books = JSON.parse(readFileSync(resolve(root, 'src/features/bible/books.json'), 'utf8'));
const canonical = new Map(books.map((b) => [b.prototypeCode ?? b.code, b.code]));

const db = new DatabaseSync(bibleDb, { readOnly: true });
const verseCount = db.prepare('SELECT max(verse) AS n FROM verses WHERE book = ? AND chapter = ?');
const exists = db.prepare('SELECT 1 FROM verses WHERE book = ? AND chapter = ? AND verse = ?');

const slug = (s) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const devotionals = readings.map(([prototypeBook, chapter, verse, title, reflection], i) => {
  const book = canonical.get(prototypeBook);
  if (!book) throw new Error(`Livro do protótipo sem correspondência: ${prototypeBook}`);
  if (!exists.get(book, chapter, verse)) throw new Error(`Referência inexistente: ${book} ${chapter}:${verse}`);
  const n = verseCount.get(book, chapter).n;
  const order = i + 1;
  return {
    id: `dev-${String(order).padStart(3, '0')}-${slug(title)}`,
    order,
    title,
    theme: null,
    reference: { book, chapter, verse },
    reading: {
      book,
      chapter,
      verseStart: Math.max(1, verse - CONTEXT),
      verseEnd: Math.min(n, verse + CONTEXT),
      provisional: true,
    },
    complementaryRefs: [],
    intro: null,
    reflection,
    reflectionQuestion: null,
    prayer: null,
    cover: COVERS[i],
    durationMinutes: null,
    editorialVersion: 1,
    review: {
      status: 'prototype',
      note: 'Texto do protótipo, sem revisão editorial registrada.',
      pendingFields: ['theme', 'intro', 'reflectionQuestion', 'prayer', 'complementaryRefs', 'durationMinutes', 'reading'],
    },
  };
});
db.close();

const output = {
  schemaVersion: 1,
  contentVersion: CONTENT_VERSION,
  cycleStart: '2026-11-26',
  source: {
    file: 'prototype/dist/devotionals.js',
    sha256,
    origin: sourceLine,
    description: 'Adaptações curtas, em português, das leituras matinais de janeiro de Morning and Evening (C. H. Spurgeon).',
  },
  covers: {
    sepulcro: { file: 'capas/sepulcro.webp', alt: 'Sepulcro aberto ao amanhecer, com a pedra removida' },
    trigo: { file: 'capas/trigo.webp', alt: 'Feixes de trigo num campo dourado' },
    videira: { file: 'capas/videira.webp', alt: 'Cacho de uvas na videira' },
    aves: { file: 'capas/aves.webp', alt: 'Aves no céu sobre um campo de lírios' },
    caminho: { file: 'capas/caminho.webp', alt: 'Caminho entre colinas ao amanhecer' },
    oliveira: { file: 'capas/oliveira.webp', alt: 'Pessoa lendo à sombra de uma oliveira' },
    ovelhas: { file: 'capas/ovelhas.webp', alt: 'Ovelhas junto a águas tranquilas' },
    emaus: { file: 'capas/emaus.webp', alt: 'Três caminhantes na estrada de Emaús ao entardecer' },
    lamparina: { file: 'capas/lamparina.webp', alt: 'Lamparina de barro acesa junto à janela, à noite' },
    livro: { file: 'capas/livro.webp', alt: 'Livro aberto com um ramo de oliveira' },
    porta: { file: 'capas/porta.webp', alt: 'Porta aberta para um caminho entre colinas' },
  },
  devotionals,
};
writeFileSync(target, JSON.stringify(output, null, 2) + '\n');
console.log(`${devotionals.length} devocionais → ${target}\nOrigem SHA-256 ${sha256}`);
