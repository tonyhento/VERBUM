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

## Parte 3 — Google (Etapa 6.3)

O login com Google do VERBUM usa a seleção de conta do próprio Android (D-062). Ele **não funciona no Expo Go**: precisa de um app instalado, gerado pelo EAS (D-064). A ordem importa, porque o Google pede o SHA-1 da chave que assina o app, e essa chave só existe depois do primeiro build.

**Resumo do que você vai criar**

| Onde | O quê | Vai para |
| --- | --- | --- |
| expo.dev | Conta Expo e projeto `verbum` | — |
| EAS | Chave de assinatura Android (criada no 1º build) | SHA-1 → Google Cloud |
| Google Cloud | Tela de consentimento OAuth | — |
| Google Cloud | Cliente OAuth **Aplicativo da Web** | Client ID → app e Supabase · Segredo → **só** Supabase |
| Google Cloud | Cliente OAuth **Android** (pacote + SHA-1) | Client ID → Supabase |
| Supabase | Provider Google ligado | — |

**Não mande ao Claude:** o segredo do cliente (`GOCSPX-…`), a senha da conta Expo, o arquivo do keystore e as senhas dele. Os **Client IDs** e o **SHA-1** são públicos e podem ser enviados.

### 3.0 Identificador do app ✅

Pacote Android **`io.github.tonyhento.verbum`**, aprovado em 01/12/2026 (D-063) e gravado em `app/app.json`. Não alterar: é o mesmo em todos os builds e no cliente OAuth Android.

### 3.1 Conta Expo e ligação do projeto

No PowerShell, na pasta `VERBUM\app`:

```powershell
npm install
npx eas-cli@latest login
npx eas-cli@latest init
```

- **`login`:** use sua conta de [expo.dev](https://expo.dev) (crie uma gratuita, se não tiver).
- **`init`:** cria o projeto no EAS e grava `extra.eas.projectId` e `owner` no `app/app.json`. Essa alteração deve ir para o Git: `git add app/app.json` e commit.

### 3.2 Variáveis públicas no EAS

O `.env` fica fora do Git, então o EAS não o recebe. Cadastre os mesmos valores públicos nos ambientes usados pelos builds:

```powershell
npx eas-cli@latest env:set --environment development --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value https://wketnhijteyiebbmjvby.supabase.co --visibility plaintext
npx eas-cli@latest env:set --environment development --environment preview --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value <sua publishable key> --visibility sensitive
```

Use `plaintext` ou `sensitive`, **nunca `secret`**: o que vai dentro do app é público. O Client ID do Google entra no passo 3.6.

### 3.3 Primeiro build de desenvolvimento (gera a chave e o SHA-1)

```powershell
npx eas-cli@latest build -p android --profile development
```

- Quando perguntar **"Generate a new Android Keystore?"**, responda **Yes**. O EAS cria e guarda a chave.
- O build roda na nuvem da Expo e leva de 10 a 20 minutos, mais o tempo na fila do plano gratuito.
- Pode deixar terminar: o mesmo APK servirá para testar depois. A configuração do Google é lida quando o app roda, não quando é compilado.

Depois, veja o SHA-1:

```powershell
npx eas-cli@latest credentials -p android
```

Escolha o perfil `development` e copie a linha **SHA1 Fingerprint** (formato `AA:BB:…`, 20 pares). Também aparece em expo.dev → projeto → *Credentials* → Android. O perfil `preview` usa a mesma chave, então é o mesmo SHA-1.

- **Duas keystores no EAS (situação do `verbum-dev`, 02/12/2026):** o `credentials` mostrou duas configurações Android — `oMlKPj65ej` (Default, SHA-1 `40:2F:…:81:61`) e `ynd1jK9TMB` (SHA-1 `17:42:…:9E:47`), esta provavelmente de uma primeira tentativa de build. As duas foram cadastradas como clientes Android no Google Cloud. Não apague nenhuma: apagar keystore não tem volta. Se aparecer outra, cadastre o SHA-1 dela também.
- **SHA-256:** não é necessário para o login com Google. Só seria usado em App Links, que o VERBUM não tem.
- **Build local (`npx expo run:android`, opcional):** exige Android Studio e assina com a chave de debug, que tem **outro** SHA-1. Se usar, crie um segundo cliente Android no passo 3.5 com o SHA-1 de debug, que aparece com `cd android; .\gradlew signingReport` depois do primeiro `run:android`.

### 3.4 Google Cloud: projeto e tela de consentimento

Em [console.cloud.google.com](https://console.cloud.google.com):

1. **Criar projeto:** no seletor de projetos → *Novo projeto* → nome `VERBUM`.
2. **Tela de consentimento:** menu *APIs e serviços* → *Tela de consentimento OAuth* (ou *Google Auth Platform*) → *Começar*.
   - **Informações do app:** nome `VERBUM` e e-mail de suporte (o seu).
   - **Público:** **Externo**.
   - **Contato:** seu e-mail.
3. **Escopos / acesso a dados:** não adicione nenhum. O VERBUM usa só os básicos (`openid`, e-mail e perfil), que dispensam verificação do Google.
4. **Público → Usuários de teste:** adicione as contas Google que vão testar (a sua e a do aparelho).
   - Enquanto o app estiver em **Teste**, só essas contas conseguem entrar.
   - Na hora de distribuir, use **Publicar app**. Com escopos básicos, não há revisão do Google.

### 3.5 Google Cloud: clientes OAuth

Em *APIs e serviços* → *Credenciais* (ou *Google Auth Platform* → *Clientes*) → **Criar cliente**:

**a) Cliente Web** (é o que o app e o Supabase usam para conferir o token):

- **Tipo:** Aplicativo da Web.
- **Nome:** `VERBUM Web (Supabase)`.
- **Origens e URIs de redirecionamento:** deixe em branco. O login nativo não usa redirecionamento.
- Ao criar, aparecem o **ID do cliente** (`…apps.googleusercontent.com`) e o **Segredo do cliente** (`GOCSPX-…`).
  - Copie os dois.
  - Guarde o segredo num gerenciador de senhas. Ele vai **só** no Supabase (3.7), nunca no app, no `.env` ou no Git.

**b) Cliente Android** (é o que autoriza o app instalado a pedir o login):

- **Tipo:** Android.
- **Nome:** `VERBUM Android (EAS)`.
- **Nome do pacote:** `io.github.tonyhento.verbum`.
- **Impressão digital SHA-1:** a do passo 3.3.
- Não tem segredo. Anote o ID do cliente.

Para um build local com chave de debug, crie mais um cliente Android com o SHA-1 de debug.

### 3.6 Client ID Web no app

1. Em `app\.env`, acrescente a linha abaixo. É o Client ID **Web**, não o Android. O Metro do build de desenvolvimento lê este arquivo.

   ```
   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=<ID do cliente Web>
   ```

2. No EAS, para os builds (o `preview` embute o valor no APK):

   ```powershell
   npx eas-cli@latest env:set --environment development --environment preview --name EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID --value <ID do cliente Web> --visibility plaintext
   ```

### 3.7 Supabase: provider Google

No painel do `verbum-dev`: *Authentication* → *Sign In / Providers* → **Google**:

- **Enable Sign in with Google:** ligado.
- **Client IDs:** o ID do cliente **Web primeiro**, depois o(s) ID(s) Android, separados por vírgula e sem espaços.
- **Client Secret:** no Google Cloud, abra o cliente Web → *Chaves secretas do cliente* → ícone de copiar. Se não vier completo, use *Adicionar segredo* e desative o antigo.
- **Client Secret (for OAuth):** o segredo do cliente Web (`GOCSPX-…`). Fica só aqui, no servidor.
- **Skip nonce check:** **desligado**. O VERBUM não precisa dele (D-062).
- **Callback URL:** ignore; é do login pelo navegador, que o VERBUM não usa.
- Salve.

Confira:

```powershell
cd app
npm run check:cloud
```

Esperado: `Client ID Web: …` ✔ e `provider Google ligado no Supabase` ✔, além do que já aparecia na Parte 1.

### 3.8 Instalar e rodar o build de desenvolvimento

1. **Instalar:** no fim do build (3.3), o EAS mostra um link e um QR code. Abra no celular, baixe o APK e instale. O Android pede para permitir "instalar apps desconhecidos" pelo navegador.
   - O app instalado se chama VERBUM, mas é a versão de desenvolvimento. O Expo Go pode continuar instalado.
2. **Rodar:** no PC, na pasta `app`, com o celular no **mesmo Wi-Fi**:

   ```powershell
   npm run start:dev
   ```

3. **Conectar:** abra o VERBUM de desenvolvimento no celular. Ele mostra o servidor do PC (ou leia o QR code do terminal).
   - Se não aparecer, tente `npx expo start --dev-client --tunnel`.
4. **Testar:** Perfil → Entrar → **Continuar com Google** → roteiro T-GOOGLE (`docs/TESTING.md` §17).

Se o `.env` mudar, pare o servidor e rode de novo com `npx expo start --dev-client --clear`.

### 3.9 APK de teste (preview)

Para testar como o usuário final, sem o PC ligado:

```powershell
npx eas-cli@latest build -p android --profile preview
```

- Gera um APK instalável pelo link do EAS. **Não** é a versão pública: a v1.0 assinada fica para a Etapa 6.8.
- Só gere depois do passo 3.6, porque o Client ID é embutido no APK durante o build.

### 3.10 O que me mandar

Pode mandar (não são segredos):

- a saída do `npm run check:cloud`;
- o resultado do roteiro T-GOOGLE;
- se der erro, a mensagem que apareceu no app.

Não mande o segredo `GOCSPX-…`, o keystore nem senhas.

**Erros comuns**

| O app mostra | Causa provável | O que fazer |
| --- | --- | --- |
| "…ainda não está configurado corretamente…" | SHA-1 ou pacote do cliente Android não conferem com o APK (DEVELOPER_ERROR), ou o Client ID do `.env` não é o Web | Conferir 3.3, 3.5b e 3.6 |
| "Não foi possível confirmar sua conta Google" | Client ID Web ausente da lista do Supabase, ou provider desligado | Conferir 3.7 |
| A seleção de conta fecha sem entrar | Conta fora da lista de usuários de teste | Conferir 3.4, passo 4 |
| Botão "Na versão instalada" | Rodando no Expo Go | Usar o build de desenvolvimento (3.8) |
| Botão "Em breve" | `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` ausente | Conferir 3.6 e reiniciar com `--clear` |

## Parte 4 — Exclusão de conta (Etapa 6.7) · depois

Edge Function publicada com `npx supabase functions deploy`. A chave administrativa fica **só** nos segredos da função, no servidor.

## Parte 5 — Builds Android (Etapa 6.8) · depois

Conta Expo, perfis `development` e `preview`, e chave de assinatura no EAS: já configurados na Parte 3 (D-064). A 6.8 acrescenta:

- perfil de release (APK assinado);
- cópia de segurança do keystore (`npx eas-cli@latest credentials -p android` → baixar);
- roteiro de testes em aparelho.
