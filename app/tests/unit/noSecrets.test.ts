/**
 * @jest-environment node
 *
 * Nenhuma credencial embutida no app (Etapa 6.1): o APK só pode conter a URL e a chave
 * pública, vindas de variáveis de ambiente no momento do build.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const APP = join(__dirname, '..', '..');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx|js|json|mjs)$/.test(name) ? [path] : [];
  });
}

const SHIPPED = [...files(join(APP, 'src')), join(APP, 'app.json'), join(APP, '.env.example')];

const PATTERNS: [string, RegExp][] = [
  ['token JWT', /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\./],
  ['secret key do Supabase', /sb_secret_[A-Za-z0-9_-]{8,}/],
  ['chave publishable fixa no código', /sb_publishable_[A-Za-z0-9_-]{8,}/],
  ['URL de projeto Supabase fixa', /https:\/\/[a-z0-9]{20}\.supabase\.co/],
  ['variável administrativa', /SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY|EXPO_PUBLIC_[A-Z_]*SECRET/],
  ['chave privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['segredo de cliente OAuth do Google', /GOCSPX-[A-Za-z0-9_-]{10,}/],
];

describe('sem credenciais no app', () => {
  it.each(PATTERNS)('nenhum arquivo do app contém %s', (_label, pattern) => {
    const hits = SHIPPED.filter((f) => pattern.test(readFileSync(f, 'utf8'))).map((f) =>
      relative(APP, f),
    );
    expect(hits).toEqual([]);
  });

  it('o app só lê as variáveis públicas do Supabase', () => {
    const envReads = new Set<string>();
    for (const f of SHIPPED) {
      for (const m of readFileSync(f, 'utf8').matchAll(/process\.env\.([A-Z0-9_]+)/g))
        envReads.add(m[1] as string);
    }
    for (const name of envReads) {
      expect(name.startsWith('EXPO_PUBLIC_') || name === 'NODE_ENV' || name === 'EXPO_OS').toBe(
        true,
      );
    }
    expect(envReads.has('EXPO_PUBLIC_SUPABASE_URL')).toBe(true);
    expect(envReads.has('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY')).toBe(true);
  });
});
