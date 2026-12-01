#!/usr/bin/env node
/**
 * Verifica a ligação do app com o projeto Supabase (Etapa 6.1).
 *
 * Uso (pasta app/):  npm run check:cloud
 *
 * Lê EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY de .env.local ou
 * .env e faz só leituras públicas, como um visitante sem conta faria:
 *   1. o serviço de autenticação responde;
 *   2. a chave publishable é aceita, e quais formas de entrada estão ligadas;
 *   3. as 13 tabelas do VERBUM existem e estão FECHADAS para quem não tem conta.
 * Não cria usuários, não grava nada e nunca imprime a chave.
 */
import { Buffer } from 'node:buffer';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import process from 'node:process';

const TABLES = [
  'profiles',
  'user_preferences',
  'highlights',
  'favorites',
  'verse_notes',
  'chapter_completions',
  'journal_entries',
  'journal_entry_refs',
  'devotional_sessions',
  'content_enrollments',
  'content_step_completions',
  'saved_content',
  'activity_log',
];

// Lê .env, .env.local etc. com o mesmo leitor do Expo (@expo/env), para enxergar
// exatamente o que o app enxerga (inclusive arquivos salvos com BOM pelo PowerShell).
const appDir = join(import.meta.dirname, '..');
const { parseProjectEnv } = createRequire(import.meta.url)('@expo/env');
const { env: fileEnv, files } = parseProjectEnv(appDir, { silent: true });

const url = (process.env.EXPO_PUBLIC_SUPABASE_URL || fileEnv.EXPO_PUBLIC_SUPABASE_URL || '')
  .trim()
  .replace(/\/+$/, '');
const key = (
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  fileEnv.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();
const googleWebClientId = (
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ||
  fileEnv.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ||
  ''
).trim();

let problems = 0;
const ok = (msg) => console.log(`  ✔ ${msg}`);
const fail = (msg) => {
  problems += 1;
  console.log(`  ✘ ${msg}`);
};
const info = (msg) => console.log(`  · ${msg}`);

console.log('VERBUM · verificação do Supabase\n');
console.log('Configuração');
info(
  `arquivos lidos: ${files.length ? files.map((f) => f.split(/[\\/]/).pop()).join(', ') : 'nenhum'}`,
);
if (!url || !key) {
  fail(
    'EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY precisam estar em app/.env (ou .env.local).',
  );
  process.exit(1);
}
if (
  key.startsWith('sb_secret_') ||
  /service_role/.test(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString())
) {
  fail(
    'A chave configurada é ADMINISTRATIVA (secret/service_role). Troque pela publishable e gere uma nova secret no painel.',
  );
  process.exit(1);
}
if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url)) fail(`URL inesperada: ${url}`);
else ok(`URL do projeto: ${url}`);
if (!/^sb_publishable_[A-Za-z0-9_-]{8,}$/.test(key))
  fail('A chave não está no formato publishable (sb_publishable_...).');
else ok(`chave publishable (${key.slice(0, 18)}…)`);

async function call(path, { auth = true } = {}) {
  const headers = auth ? { apikey: key } : {};
  try {
    const res = await fetch(`${url}${path}`, { headers, signal: AbortSignal.timeout(15000) });
    let body = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    return { status: res.status, body };
  } catch (error) {
    return { status: 0, body: null, error: error?.name ?? 'erro' };
  }
}

console.log('\nServiço de autenticação');
const health = await call('/auth/v1/health');
if (health.status === 0) {
  fail(
    `sem resposta (${health.error}). Verifique a internet ou se o projeto está pausado no painel.`,
  );
  process.exit(1);
}
if (health.status === 200) ok('respondendo');
else fail(`respondeu ${health.status}`);

const settings = await call('/auth/v1/settings');
if (settings.status === 200 && settings.body) {
  ok('chave aceita pelo projeto');
  const ext = settings.body.external ?? {};
  info(
    `e-mail: ${ext.email ? 'ligado' : 'desligado'} · Google: ${ext.google ? 'ligado' : 'desligado (configurar na Etapa 6.3)'}`,
  );
  info(`novos cadastros: ${settings.body.disable_signup ? 'BLOQUEADOS' : 'permitidos'}`);
  if (ext.anonymous_users)
    fail(
      'entrada anônima LIGADA: desligue em Authentication → Sign In / Providers (o VERBUM não usa).',
    );
  if (ext.apple) info('Apple aparece ligado: a v1.0 não usa Apple (D-053); pode desligar.');

  console.log('\nGoogle (Etapa 6.3)');
  if (!googleWebClientId) {
    info('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ausente: o botão do Google fica "Em breve".');
  } else if (googleWebClientId.startsWith('GOCSPX-')) {
    fail(
      'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID contém o SEGREDO do cliente (GOCSPX-…). Use o Client ID e gere um novo segredo no Google Cloud.',
    );
  } else if (!/^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(googleWebClientId)) {
    fail(
      'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID não parece um Client ID do Google (….apps.googleusercontent.com).',
    );
  } else {
    ok(`Client ID Web: ${googleWebClientId.split('-')[0]}-…apps.googleusercontent.com`);
    if (ext.google) ok('provider Google ligado no Supabase');
    else
      fail(
        'provider Google DESLIGADO no Supabase: ligue em Authentication → Sign In / Providers → Google.',
      );
  }
} else if (settings.status === 401) {
  fail('a chave publishable foi recusada (401). Copie de novo em Project Settings → API Keys.');
} else {
  fail(`configurações de autenticação: resposta ${settings.status}`);
}

console.log('\nTabelas do VERBUM (acesso sem conta deve ser negado)');
let missing = 0;
let open = 0;
for (const table of TABLES) {
  const r = await call(`/rest/v1/${table}?select=*&limit=1`);
  const code = r.body?.code ?? '';
  if (r.status === 401 || r.status === 403 || code === '42501') {
    ok(`${table}: existe e está fechada para visitantes`);
  } else if (code === 'PGRST205' || r.status === 404) {
    missing += 1;
    fail(`${table}: não existe (migrações ainda não aplicadas)`);
  } else if (r.status === 200) {
    open += 1;
    fail(
      `${table}: RESPONDEU SEM CONTA (${Array.isArray(r.body) ? r.body.length : '?'} linhas). Não use o app até corrigir.`,
    );
  } else {
    fail(`${table}: resposta inesperada ${r.status} ${code}`);
  }
}

console.log('');
if (missing === TABLES.length) {
  console.log(
    'Resultado: projeto alcançável, mas as migrações ainda não foram aplicadas (docs/SUPABASE_SETUP.md, 1.2).',
  );
} else if (open > 0) {
  console.log('Resultado: ATENÇÃO — há tabela acessível sem conta. Avise antes de continuar.');
} else if (problems === 0) {
  console.log(
    'Resultado: tudo certo — projeto alcançável, chave pública válida e tabelas protegidas.',
  );
} else {
  console.log(`Resultado: ${problems} item(ns) a revisar (acima).`);
}
process.exit(problems === 0 ? 0 : 1);
