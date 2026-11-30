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

## Parte 1 — Projeto e banco (Etapa 6.1) ⏳ fazer agora

### 1.1 Criar o projeto

1. Acesse https://supabase.com/dashboard e entre (ou crie a conta).
2. **New project**:
   - **Name:** `verbum`;
   - **Database password:** clique em *Generate a password* e **guarde-a** no gerenciador de senhas;
   - **Region:** *South America (São Paulo)*, mais perto dos usuários;
   - em *Security / Data API*, mantenha o **Data API ligado**. As migrações concedem as permissões explicitamente, então tanto faz se a exposição automática de tabelas novas estiver ligada ou desligada;
   - **Plano:** o Free serve para desenvolvimento. Projetos Free são **pausados após cerca de uma semana sem uso**; antes de distribuir o APK a usuários reais, decida o plano (pendência registrada).
3. Espere o projeto ficar pronto (alguns minutos).

### 1.2 Aplicar as migrações (tabelas, RLS e permissões)

No PowerShell, na pasta `VERBUM` (a que contém `supabase` e `app`):

```powershell
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push
npx supabase migration list
```

- **`login`:** abre o navegador para autorizar o CLI.
- **`SEU_PROJECT_REF`:** é o código do endereço do painel. Em `https://supabase.com/dashboard/project/abcdefghijklmnop`, o ref é `abcdefghijklmnop`.
- **`link`:** pede a **senha do banco**. Digite no próprio terminal.
- **`db push`:** mostra as 2 migrações (`20261130160000_sync_foundation` e `20261130160100_personal_tables`) e pede confirmação.
- **`migration list`:** as duas devem aparecer nas colunas *Local* e *Remote*.

### 1.3 Conferir no painel

- **Table Editor:**
  - 13 tabelas em `public`: `profiles`, `user_preferences`, `highlights`, `favorites`, `verse_notes`, `chapter_completions`, `journal_entries`, `journal_entry_refs`, `devotional_sessions`, `content_enrollments`, `content_step_completions`, `saved_content`, `activity_log`;
  - todas sem o aviso "RLS disabled";
  - todas vazias.
- **Advisors → Security Advisor:** não deve haver erros (nível *Error*) sobre as tabelas do VERBUM. Se aparecer algum, copie o **título** do aviso (sem dados) e me mande.

### 1.4 Ligar o app ao projeto

1. No painel, abra **Project Settings → API Keys** e copie a **Publishable key** (`sb_publishable_...`). Pegue a **Project URL** em **Project Settings → Data API** (ou no botão *Connect*), no formato `https://abcdefghijklmnop.supabase.co`.
2. Em `VERBUM\app`, copie `.env.example` para **`.env.local`** e preencha:

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

   O `.env.local` não é versionado (está no `.gitignore`).
3. Reinicie o servidor do Expo com `--clear`. Nesta parte o app ainda não usa a nuvem: as telas de entrada chegam na 6.2.

### 1.5 Testes de segurança contra o Supabase de verdade (recomendado)

As políticas já foram testadas num Postgres 16 real com uma imitação do esquema `auth` do Supabase (175 verificações, `supabase/rls-tests`). Para repeti-las na pilha oficial:

- **Opção A (preferida):** usar o Supabase local, que exige o Docker Desktop no Windows. Na pasta `VERBUM`:

  ```powershell
  npx supabase start
  npx supabase db reset
  psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f supabase/rls-tests/rls_policies.sql
  ```

  O resultado esperado termina em `RLS: todas as verificações passaram`. O `psql` vem com o instalador do PostgreSQL. Se não tiver, me avise e preparo outra forma.
- **Opção B:** um segundo projeto, só de teste, nunca o de produção. O script cria e desfaz duas contas fictícias dentro de uma transação. Alguns projetos hospedados não permitem criar usuários em `auth.users` por SQL; nesse caso, use a opção A.

### 1.6 O que me mandar

- "Parte 1 concluída".
- A saída de `npx supabase migration list`.
- Quantas tabelas aparecem e se o Security Advisor mostrou algum erro (só o título).
- Se rodou o teste da 1.5, a última linha da saída.

**Não mande** chaves, senhas nem o conteúdo do `.env.local`.

---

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
