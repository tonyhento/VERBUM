// Gera o catálogo de Explorar a partir do protótipo (prototype/dist/app.js):
//   src/content/explore.json                 jornadas e estudos
//   src/content/plan-biblia-em-um-ano.json   plano anual (365 dias)
//   scripts/reports/explore-content-report.md  auditoria e validação
//
// Uso (na pasta app/):  node scripts/build-explore.mjs
//
// - Títulos, descrições, perguntas e orientações são copiados SEM alteração.
// - Campos que o protótipo não tem (objetivo, introdução, oração, duração,
//   tema) ficam null e entram em pendingFields; nada é inventado.
// - Texto bíblico não é copiado: cada etapa guarda só a referência, conferida
//   no banco SQLite validado.
// - O plano anual reproduz a regra do protótipo (1.189 capítulos em 365 dias,
//   ordem canônica) e é validado: cada capítulo existe e aparece uma única vez.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const sourcePath = resolve(root, '../prototype/dist/app.js');
const CONTENT_VERSION = '2026.11.1';

const raw = readFileSync(sourcePath, 'utf8');
const sha256 = createHash('sha256').update(raw).digest('hex');
const grab = (name) => {
  const m = raw.match(new RegExp(`const ${name} ?= ?(\\[[\\s\\S]*?\\n\\]);`));
  if (!m) throw new Error(`${name} não encontrado no protótipo`);
  return vm.runInNewContext(m[1]);
};
const plans = grab('plans');
const reflections = grab('reflections');

const books = JSON.parse(readFileSync(resolve(root, 'src/features/bible/books.json'), 'utf8'));
const byPrototype = new Map(books.map((b) => [b.prototypeCode ?? b.code, b]));
const byCode = new Map(books.map((b) => [b.code, b]));
const db = new DatabaseSync(resolve(root, 'assets/db/bible-blivre-2018.db'), { readOnly: true });
const legacy = db.prepare('SELECT canonical FROM legacy_ids WHERE legacy_id = ?');
const maxVerse = db.prepare('SELECT max(verse) AS n FROM verses WHERE book = ? AND chapter = ?');

const problems = [];
function resolveRef(ref, range) {
  let book;
  let chapter;
  const l = legacy.get(ref);
  if (l) {
    [book, chapter] = l.canonical.split('.');
    chapter = Number(chapter);
  } else {
    const m = /^([1-3]?[A-Z]{2,3})-(\d+)$/.exec(ref);
    if (!m) throw new Error(`Referência não reconhecida: ${ref}`);
    book = byPrototype.get(m[1])?.code;
    chapter = Number(m[2]);
  }
  const n = book ? maxVerse.get(book, chapter)?.n : null;
  if (!n) throw new Error(`Capítulo inexistente: ${ref}`);
  const verseStart = range ? range[0] : 1;
  const verseEnd = range ? range[1] : n;
  if (verseStart < 1 || verseEnd > n || verseEnd < verseStart) problems.push(`${ref} ${verseStart}-${verseEnd} fora do capítulo (${n})`);
  return { book, chapter, verseStart, verseEnd, wholeChapter: !range };
}

const slug = (s) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Capa por conteúdo, entre as imagens já aprovadas (nenhuma imagem nova). */
const COVERS = {
  'Primeiros passos na fé': 'livro',
  'Descanso para a alma': 'vale',
  'Conhecendo Jesus': 'arco',
  'A luz em João': 'paginas',
  'Como ler a Bíblia': 'livro',
};

const items = plans.map((p, i) => {
  const kind = p.category === 'Jornadas' ? 'journey' : p.category === 'Estudos' ? 'study' : null;
  if (!kind) throw new Error(`Categoria desconhecida: ${p.category}`);
  if (p.lessons.length !== p.refs.length) problems.push(`${p.title}: ${p.lessons.length} lições × ${p.refs.length} referências`);
  if (!reflections[i] || reflections[i].length !== p.lessons.length) problems.push(`${p.title}: perguntas de reflexão incompletas`);
  const id = `${kind === 'journey' ? 'jornada' : 'estudo'}-${slug(p.title)}`;
  return {
    id,
    kind,
    title: p.title,
    description: p.description,
    goal: null,
    theme: null,
    cover: COVERS[p.title] ?? null,
    durationMinutes: null,
    editorialVersion: 1,
    review: {
      status: 'prototype',
      note: 'Texto do protótipo, sem revisão editorial registrada.',
      pendingFields: ['goal', 'theme', 'intro', 'prayer', 'durationMinutes', ...(p.guidance ? [] : ['explanation'])],
    },
    steps: p.lessons.map((title, j) => ({
      id: `${id}/${String(j + 1).padStart(2, '0')}`,
      order: j + 1,
      title,
      passage: resolveRef(p.refs[j], p.ranges?.[j]),
      intro: null,
      explanation: p.guidance?.[j] ?? null,
      question: reflections[i]?.[j] ?? null,
      prayer: null,
    })),
  };
});

// Plano anual: mesma regra do protótipo (floor(i·N/365) … floor((i+1)·N/365)).
const chapters = db.prepare('SELECT book, chapter FROM chapters ORDER BY first_verse_id').all().map((r) => `${r.book}.${r.chapter}`);
const DAYS = 365;
const days = Array.from({ length: DAYS }, (_, i) =>
  chapters.slice(Math.floor((i * chapters.length) / DAYS), Math.floor(((i + 1) * chapters.length) / DAYS)),
);
const flat = days.flat();
const sizes = days.map((d) => d.length);
const planChecks = {
  chapters: chapters.length,
  covered: new Set(flat).size,
  duplicates: flat.length - new Set(flat).size,
  emptyDays: sizes.filter((n) => n === 0).length,
  minPerDay: Math.min(...sizes),
  maxPerDay: Math.max(...sizes),
  canonicalOrder: flat.every((c, i) => c === chapters[i]),
};
if (planChecks.covered !== 1189 || planChecks.duplicates || planChecks.emptyDays || !planChecks.canonicalOrder) {
  throw new Error(`Plano anual inválido: ${JSON.stringify(planChecks)}`);
}
db.close();
if (problems.length) throw new Error(`Problemas no conteúdo:\n${problems.join('\n')}`);

const source = { file: 'prototype/dist/app.js', sha256 };
writeFileSync(
  resolve(root, 'src/content/explore.json'),
  JSON.stringify({ schemaVersion: 1, contentVersion: CONTENT_VERSION, source, items }, null, 2) + '\n',
);
const plan = {
  schemaVersion: 1,
  contentVersion: CONTENT_VERSION,
  source,
  id: 'plano-biblia-em-um-ano',
  kind: 'plan',
  title: 'Bíblia em um ano',
  description: '66 livros em 365 dias, com 3 ou 4 capítulos por dia.',
  cover: 'paginas',
  editorialVersion: 1,
  review: { status: 'prototype', note: 'Regra de distribuição do protótipo, validada por script.', pendingFields: [] },
  days: days.map((refs, i) => ({ day: i + 1, chapters: refs })),
};
writeFileSync(resolve(root, 'src/content/plan-biblia-em-um-ano.json'), JSON.stringify(plan) + '\n');

const fmt = (p) => {
  const b = byCode.get(p.book)?.name ?? p.book;
  return p.wholeChapter ? `${b} ${p.chapter}` : `${b} ${p.chapter}:${p.verseStart}–${p.verseEnd}`;
};
const report = `# Auditoria do conteúdo de Explorar

Gerado por \`scripts/build-explore.mjs\` em ${new Date().toISOString().slice(0, 10)} a partir de \`prototype/dist/app.js\` (SHA-256 \`${sha256}\`).

## Inventário

| Conteúdo | Tipo | Etapas | Explicação | Pergunta | Objetivo · introdução · oração · duração | Capa (imagem aprovada) |
| --- | --- | --- | --- | --- | --- | --- |
${items
  .map(
    (it) =>
      `| ${it.title} | ${it.kind === 'journey' ? 'Jornada' : 'Estudo'} | ${it.steps.length} | ${it.steps.every((s) => s.explanation) ? 'Sim' : 'Não'} | ${it.steps.every((s) => s.question) ? 'Sim' : 'Não'} | Não existem (pendentes) | ${it.cover} |`,
  )
  .join('\n')}
| Bíblia em um ano | Plano | 365 dias | — | — | — | paginas |
| Devocionais | Catálogo | 30 | — | — | Ver devotionals.json | por devocional |

## Referências por etapa (conferidas no banco)

${items.map((it) => `**${it.title}**: ${it.steps.map((s) => fmt(s.passage)).join(' · ')}`).join('\n\n')}

## Plano Bíblia em um ano

| Verificação | Resultado |
| --- | --- |
| Capítulos no banco | ${planChecks.chapters} |
| Capítulos cobertos pelo plano | ${planChecks.covered} |
| Duplicações | ${planChecks.duplicates} |
| Dias vazios | ${planChecks.emptyDays} |
| Capítulos por dia | ${planChecks.minPerDay} a ${planChecks.maxPerDay} |
| Ordem canônica (Gênesis → Apocalipse) | ${planChecks.canonicalOrder ? 'Sim' : 'Não'} |

## Simulações e pendências do protótipo

- Nenhuma jornada ou estudo tem imagem própria; as capas reutilizam as 4 imagens aprovadas (procedência ainda pendente).
- Objetivo espiritual, introdução, oração, tema e duração estimada não existem e não foram escritos.
- "Primeiros passos na fé", "Descanso para a alma" e "A luz em João" usam capítulos inteiros (João 1 tem 51 versículos).
- O protótipo mostrava "Plano anual · 0/365 dias" sem persistência real por identidade; agora o progresso vem do SQLite.
`;
writeFileSync(resolve(root, 'scripts/reports/explore-content-report.md'), report);
console.log(`${items.length} jornadas/estudos, plano com ${DAYS} dias (${planChecks.minPerDay}–${planChecks.maxPerDay} capítulos/dia)`);
