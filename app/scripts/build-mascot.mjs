// Gera src/components/mascot/layers.ts a partir das camadas em assets/mascot/*.svg.
//
// Cada pose da ovelha é desenhada em camadas SVG com o mesmo viewBox (420 × 420),
// empilhadas e animadas separadamente pelo componente Mascot (D-060).
// Nome do arquivo: "<pose>--<camada>.svg". A ordem das camadas (do fundo para a
// frente) e as animações ficam em src/components/mascot/poses.ts.
//
// Uso: npm run build:mascot

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = join(root, 'assets', 'mascot');
const target = join(root, 'src', 'components', 'mascot', 'layers.ts');

const files = readdirSync(sourceDir)
  .filter((f) => f.endsWith('.svg'))
  .sort();

if (files.length === 0) {
  throw new Error(`Nenhuma camada encontrada em ${sourceDir}`);
}

const entries = files.map((file) => {
  const name = file.replace(/\.svg$/, '');
  if (!/^[a-z-]+--[a-z]+$/.test(name)) {
    throw new Error(`Nome de camada inválido: ${file} (esperado "<pose>--<camada>.svg")`);
  }
  const xml = readFileSync(join(sourceDir, file), 'utf8')
    .replace(/<\?xml[^>]*>/g, '')
    .replace(/>\s+</g, '><')
    .trim();
  if (!xml.startsWith('<svg') || !xml.includes('viewBox="0 0 420 420"')) {
    throw new Error(`${file}: a camada precisa ser um <svg> com viewBox 0 0 420 420`);
  }
  if (/<(script|image|foreignObject|style)\b/i.test(xml)) {
    throw new Error(`${file}: camadas só podem conter formas vetoriais`);
  }
  return [name, xml];
});

const body = entries
  .map(([name, xml]) => `  '${name}':\n    '${xml.replace(/'/g, "\\'")}',`)
  .join('\n');

const output = `/* Arquivo gerado por scripts/build-mascot.mjs — não edite à mão. */
/* Fonte: assets/mascot/*.svg (desenho próprio do projeto, D-060). */

export const MASCOT_LAYERS = {
${body}
} as const;

export type MascotLayerName = keyof typeof MASCOT_LAYERS;
`;

writeFileSync(target, output);
console.log(`build:mascot → ${entries.length} camadas em ${target.replace(root + '/', '')}`);
