# VERBUM — Configuração do Supabase

Este guia é para o responsável pelo produto. Cada parte só é feita quando a etapa correspondente pedir. Nada aqui é feito pelo Claude: criar contas, guardar senhas e colar chaves é com você.

**Regras de segurança (valem para todas as partes):**

- **Nunca** envie ao Claude, cole em arquivos versionados ou em mensagens:
  - a senha do banco;
  - a **secret key** (`sb_secret_...`) ou a **service_role**;
  - o segredo do cliente OAuth do Google (`GOCSPX-...`);
  - a senha do SMTP.
- O app só usa a **URL do projeto** e a **publishable key** (`sb_publishable_...`), que são públicas por natureza e vão dentro do APK. O app recusa uma secret key se ela aparecer por engano.
- Guarde a senha do banco num gerenciador de senhas.

---

## Parte 1 — Projeto e banco (Etapa 6.1)

Estado em 30/11/2026:

- **Projeto criado** pelo responsável: organização `VERBUM`, projeto `verbum-dev`, plano Free.
- **`app/.env`** criado com a URL e a publishable key. O arquivo fica fora do Git. No PowerShell 5.1, prefira `Set-Content -Encoding ascii` para criar `.env`: `-Encoding utf8` grava um BOM. O Expo e o verificador toleram o BOM, mas outras ferramentas podem não tolerar.
- **Migrações:** ✅ aplicadas.
- **Security Advisor:** ✅ sem problemas.
- **Testes de RLS:** ✅ aprovados no projeto.
- **`npm run check:cloud`:** ✅ tudo certo (30/11/2026).

**Parte 1 concluída.**

O ambiente do Claude não alcança `*.supabase.co`: o proxy bloqueia. Por isso os comandos abaixo rodam no seu PC.

Os comandos usam o CLI **fixado na versão 3.4.0** (`npx supabase@3.4.0`), a mesma usada para preparar os arquivos. Rode tudo no **PowerShell, na pasta `VERBUM`** (a que contém `supabase` e `app`). No CLI 3, sem `--remote` o comando vale para o banco local; com `--remote`, para o projeto ligado.

### 1.1 Conferir a ligação do app (antes das migrações)

```powershell
cd app
npm install
npm run check:cloud
cd ..
```

Esperado agora: configuração ✔, serviço respondendo ✔, chave aceita ✔ e as 13 tabelas marcadas como "não existe (migrações ainda não aplicadas)".

### 1.2 Ligar o CLI ao projeto

```powershell
npx supabase@3.4.0 login
npx supabase@3.4.0 link --project-ref wketnhijteyiebbmjvby
```

- **`login`:** abre o navegador.
- **`link`:** pode pedir a **senha do banco**. Digite no terminal; não mande a ninguém. Se esqueceu a senha, redefina em *Project Settings → Database → Reset database password*.

> **Não rode `supabase config push`.** O `supabase/config.jsonc` descreve o ambiente local. Enviá-lo mudaria as configurações de autenticação do projeto (por exemplo, ligaria o Google sem credenciais). As configurações do projeto hospedado são feitas pelo painel, nas Partes 2 e 3.

### 1.3 Aplicar as migrações

```powershell
npx supabase@3.4.0 db push --remote --dry-run
npx supabase@3.4.0 db push --remote
npx supabase@3.4.0 migration list --remote
```

- **`--dry-run`:** só mostra o que seria aplicado. Devem aparecer exatamente `20261130160000_sync_foundation.sql` e `20261130160100_personal_tables.sql`.
- **`db push --remote`:** aplica as duas migrações. Confirme quando perguntar.
- **`migration list`:** as duas versões devem aparecer em *Local* e em *Remote*.

**Alternativa sem CLI** (só se o CLI não funcionar): no painel, abra *SQL Editor*, cole e execute o conteúdo de cada arquivo de `supabase/migrations`, na ordem. Depois rode `npx supabase@3.4.0 migration repair --status applied 20261130160000 20261130160100 --remote`, para o histórico ficar correto. Sem isso, o próximo `db push` tentaria aplicar tudo de novo.

### 1.4 Conferir a segurança

```powershell
npx supabase@3.4.0 db advisors --remote --type security --level warn
npx supabase@3.4.0 db query --remote -f supabase/rls-tests/rls_policies.sql
cd app
npm run check:cloud
```

- **`db advisors`:** o Security Advisor do Supabase. Não deve haver nada sobre as tabelas do VERBUM.
- **`db query`:** as 175 verificações de RLS com duas contas fictícias, rodadas no projeto. Tudo acontece numa transação desfeita no fim: nada fica gravado. O CLI pede confirmação porque é um projeto hospedado.
  - Resultado esperado: `RLS: todas as verificações passaram`.
  - Se aparecer `FALHOU: …` ou um erro de permissão em `auth.users`, me mande a linha.
  - Rode **só no `verbum-dev`**, nunca num projeto com usuários reais.
- **`check:cloud`:** agora deve mostrar as 13 tabelas como "existe e está fechada para visitantes".

### 1.5 No painel

*Authentication → Sign In / Providers:* deixe **Allow anonymous sign-ins desligado**. O VERBUM não usa entrada anônima; o visitante funciona sem servidor.

### 1.6 O que me mandar

A saída (pode colar inteira; não contém segredos) de:

- `npm run check:cloud` (antes e depois das migrações);
- `migration list --remote`;
- `db advisors`;
- a última linha do `db query`.

**Não mande** a senha do banco, a secret key, o token do `supabase login` nem o conteúdo do `.env`.

## Parte 2 — Autenticação por e-mail (Etapa 6.4) · depois

Será detalhada na 6.4:

- código de 6 dígitos e validade de 10 minutos;
- modelo de e-mail do VERBUM;
- SMTP próprio, obrigatório para enviar a usuários externos. O SMTP padrão do Supabase só envia para membros da equipe do projeto e tem limite baixo.

## Parte 3 — Google (Etapa 6.3) · depois

Será detalhada na 6.3:

- projeto no Google Cloud;
- tela de consentimento;
- Client IDs Web e Android, com o SHA-1 da chave de assinatura do APK;
- provider Google no Supabase.

## Parte 4 — Exclusão de conta (Etapa 6.7) · depois

Edge Function publicada com `npx supabase functions deploy`. A chave administrativa fica **só** nos segredos da função, no servidor.

## Parte 5 — Builds Android (Etapa 6.8) · depois

- conta Expo/EAS;
- perfis de build (development, preview APK, release APK);
- guarda da chave de assinatura.
