/**
 * Gera a pasta que vai para o servidor: o site de apresentação na raiz e o app em /app.
 *
 *   npm run build:web    →  VERBUM/publicar/
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(APP, '..', 'site');
const OUT = join(APP, '..', 'publicar');
const DIST = join(APP, 'dist');

const run = spawnSync(
  'npx',
  ['expo', 'export', '--platform', 'web', '--output-dir', 'dist', '--clear'],
  {
    cwd: APP,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, VERBUM_WEB: '1' },
  },
);
if (run.status !== 0) process.exit(run.status ?? 1);

/** Lista os arquivos do app para o uso sem internet (com '/' também no Windows). */
function list(dir, base) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? list(join(dir, e.name), `${base}/${e.name}`) : [`${base}/${e.name}`],
  );
}
const files = ['_expo', 'assets']
  .flatMap((d) => (existsSync(join(DIST, d)) ? list(join(DIST, d), `/app/${d}`) : []))
  .filter((f) => !f.endsWith('.map'))
  .map((f) => encodeURI(f))
  .sort();
const version = createHash('sha256')
  .update(files.join('\n') + readFileSync(join(DIST, 'index.html'), 'utf8'))
  .digest('hex')
  .slice(0, 12);
const sw = join(DIST, 'sw.js');
writeFileSync(
  sw,
  readFileSync(sw, 'utf8')
    .replace('__VERSAO__', version)
    .replace('/*__ARQUIVOS__*/ []', JSON.stringify(files)),
);

if (readFileSync(join(SITE, 'privacidade.html'), 'utf8').includes('@@')) {
  throw new Error('Falta o e-mail de contato em site/privacidade.html (@@EMAIL@@).');
}
mkdirSync(OUT, { recursive: true });
for (const name of readdirSync(OUT)) {
  rmSync(join(OUT, name), { recursive: true, force: true });
}
const OLD = /-anterior\.|[\\/]screens$|lumi-diario\.png$|README\.md$/;
cpSync(SITE, OUT, { recursive: true, filter: (src) => !OLD.test(src.slice(SITE.length)) });
cpSync(DIST, join(OUT, 'app'), { recursive: true });
rmSync(DIST, { recursive: true, force: true });
console.log(
  `\nPronto: ${OUT}\n- site na raiz\n- app em /app (versão ${version}, ${files.length} arquivos)`,
);
