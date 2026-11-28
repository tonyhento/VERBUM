# VERBUM — Arquitetura

**Atualizado em:** 28/11/2026 (Etapa 1 — fundação técnica)

Legenda: ✅ implementado na Etapa 1 · 🔜 previsto (com a etapa) · 📝 proposta ainda não aprovada.

## 1. Stack

| Peça | Versão | Situação |
| --- | --- | --- |
| Expo SDK | 58 (`expo ~58.1.0`) | ✅ D-021 — versão aberta pelo Expo Go atual das lojas |
| React Native / React | 0.88.1 / 19.3.0 | ✅ |
| TypeScript | ~6.0, `strict` + `noUncheckedIndexedAccess` | ✅ |
| Expo Router | ~58.0.33, rotas em `src/app/` | ✅ |
| Expo SQLite | ~58.0.18 (FTS5 habilitado por padrão) | ✅ |
| Zustand | 5.1 | ✅ |
| Lucide React Native | 1.83 (+ `react-native-svg` 15.16, incluso no Expo Go) | ✅ D-013 |
| Expo Font + Source Serif 4 | `@expo-google-fonts/source-serif-4` 0.4.2 | ✅ D-009, D-022 |
| Jest + jest-expo + Testing Library | 30 / ~58.0.16 / 14.1 | ✅ |
| ESLint (eslint-config-expo) + Prettier | 9 / 3 | ✅ |
| Supabase | — | 🔜 Etapa de autenticação/sincronização. Nenhum serviço externo configurado. |

Requisito de Node.js: `^22.13.0`, `^24.3.0` ou `>=26` (exigência do SDK 58; o script do banco usa `node:sqlite`, disponível nessas versões).

Dependências instaladas com `npx expo install` (versões do mapa oficial do SDK 58). `react-dom` foi fixado em 19.3.0 porque o Expo Router o exige como dependência par; sem a fixação, o npm instalava 19.3.1, incompatível com `react` 19.3.0.

Não instalados por não serem necessários ainda: Reanimated, Gesture Handler, expo-haptics, expo-clipboard, expo-notifications, supabase-js. Entram nas etapas que os usarem.

## 2. Princípios

1. **Local primeiro.** O SQLite do aparelho é a fonte da verdade; a nuvem será uma cópia sincronizada.
2. **Camadas claras.** Telas (`src/app`) → componentes e hooks → repositórios → bancos. Telas não fazem SQL nem chamam serviços diretamente.
3. **Conteúdo separado de dados do usuário.** Bíblia somente leitura (`bible-blivre-2018.db`) e dados graváveis (`verbum-user.db`) em arquivos distintos.
4. **Referência canônica** `BOOK.C.V` com códigos USFM em todo o sistema.
5. **Sem abstração antecipada.** Pastas e módulos só ganham código quando uma etapa precisa deles.

## 3. Estrutura do repositório

```
VERBUM/
├─ CLAUDE.md                     instruções permanentes
├─ README.md                     visão geral e como rodar
├─ docs/                         documentação permanente
├─ prototype/                    protótipo web original (somente consulta)
│  ├─ dist/  supabase/  BRIEFING-EXPO.md  ERRATA-BIBLIA.md
│  ├─ README.md                  como abrir o protótipo
│  └─ CHECKSUMS.sha256           integridade dos arquivos originais
└─ app/                          aplicativo Expo
   ├─ app.json                   nome, esquema "verbum", plugins, rotas tipadas
   ├─ package.json               scripts e dependências
   ├─ AGENTS.md                  orientações oficiais do template Expo SDK 58
   ├─ assets/
   │  ├─ db/bible-blivre-2018.db banco bíblico gerado (7,6 MB, FTS5)
   │  ├─ images/                 capas e ovelha preservadas do protótipo
   │  └─ *.png                   ícone, ícone adaptativo e favicon PROVISÓRIOS (V)
   ├─ scripts/                   manutenção e geração de dados (Node.js)
   │  ├─ build-bible-db.mjs      protótipo → SQLite validado + manifesto
   │  ├─ extract-errata.mjs      ERRATA-BIBLIA.md → JSON auditável
   │  └─ data/errata-blivre-2018.json
   ├─ src/
   │  ├─ app/                    ROTAS (Expo Router)
   │  │  ├─ _layout.tsx          provedores: área segura, tema, bancos, fontes; pilha raiz
   │  │  ├─ (tabs)/_layout.tsx   abas: Início, Bíblia, Explorar, Diário, Caminhada (D-006)
   │  │  ├─ (tabs)/index.tsx     Início
   │  │  ├─ (tabs)/biblia.tsx · explorar.tsx · diario.tsx · caminhada.tsx
   │  │  ├─ perfil.tsx           perfil contextual (aberto pelo avatar)
   │  │  └─ +not-found.tsx
   │  ├─ components/             componentes de interface do design system
   │  ├─ features/               regras por domínio (sem interface)
   │  │  ├─ bible/               books.json (66 livros), books.ts, reference.ts, verseText.ts
   │  │  └─ devotional/          editorialDate.ts (D-012)
   │  ├─ theme/                  DESIGN TOKENS: colors, typography, metrics, fonts, ThemeProvider
   │  ├─ database/               abertura dos bancos, migrações, DatabaseProvider, manifesto
   │  ├─ repositories/           acesso a dados: bibleRepository, settingsRepository
   │  ├─ state/                  estado global (Zustand): preferências, toast
   │  ├─ hooks/                  hooks reutilizáveis (useBibleMeta)
   │  ├─ services/               integrações externas (vazio na Etapa 1, ver README)
   │  ├─ types/                  tipos compartilhados (bible, settings)
   │  └─ utils/                  funções puras (datas, texto)
   └─ tests/
      ├─ unit/                   funções puras, tema (contraste AA), store
      ├─ data/                   banco bíblico, errata, migrações (Node + node:sqlite)
      ├─ components/             componentes com Testing Library
      └─ tsconfig.json           tipos de Jest/Node só para os testes
```

Regra das rotas: tudo em `src/app/` é tela. Código que não é tela fica fora dessa pasta.

Importações usam o alias `@/` para `src/` (ex.: `import { useTheme } from '@/theme'`).

## 4. Dados de conteúdo (somente leitura) ✅

- `scripts/build-bible-db.mjs` lê `prototype/dist/bible.js`, valida (66 livros, 1.189 capítulos, 31.102 versículos, sem vazios, numeração contínua), converte para códigos USFM e grava:
  - `books`, `verses`, `meta`, `text_changes` (errata auditável) e `verses_fts` (FTS5 sem conteúdo duplicado, texto sem colchetes, busca sem acento).
  - `src/database/bible-db-manifest.json` com `buildId`, SHA-256 e contagens.
- A geração é determinística: rodar o script duas vezes produz o mesmo SHA-256.
- No app, `openBibleDatabase()` copia o banco empacotado para o aparelho na primeira execução e o recopia quando o `buildId` do pacote muda. O banco é aberto com `PRAGMA query_only`.
- Devocionais, jornadas e estudos em JSON tipado: 🔜 Etapas 3 e 5.

## 5. Dados do usuário (local) ✅ parcial

`verbum-user.db` com migrações controladas por `PRAGMA user_version`, cada uma numa transação exclusiva. Migração 1: tabela `settings` (nome, tema, tamanho da fonte do leitor).

As demais tabelas de [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) entram com as etapas que as usam, sempre como novas migrações.

## 6. Sincronização (D-007 aprovada) 🔜

Por entidade, com:

1. Tabelas espelhadas no Postgres, `user_id` + RLS `auth.uid() = user_id`.
2. **Idempotência:** IDs UUID v7 gerados no aparelho; envio por `upsert`, de modo que reenviar o mesmo registro não duplica nada.
3. **Push** de registros `dirty` em lote; **pull** por cursor `server_updated_at`.
4. **Conflitos:** último a escrever vence por registro; no diário, regra da cópia em conflito (D-008, proposta).
5. **Exclusões** por `deleted_at` (tombstones), purgadas no servidor depois de um prazo.
6. **Isolamento entre contas:** `owner_id` local (`guest` ou o UUID do usuário) e RLS no servidor. Trocar de conta nunca mistura dados.
7. **Visitante → conta:** importação apenas com confirmação explícita.

## 7. Autenticação (D-004, D-005 aprovadas) 🔜

Modo visitante, e-mail com código de 6 dígitos (Supabase Auth OTP), Google e Apple (somente iOS). Login nativo Google/Apple exige development build; o Expo Go continua servindo para o restante. Exclusão de conta por Edge Function com a service role apenas no servidor.

## 8. Tema ✅

- `ThemeProvider` resolve a preferência (`light`, `dark`, `system`) em um esquema e entrega tokens via `useTheme()`.
- Padrão: **claro** (interface prioritariamente clara). O tema escuro existe nos tokens, mas é proposta (D-010) e não está exposto na interface.
- `app.json` usa `userInterfaceStyle: automatic` para permitir o escuro no futuro; `expo-system-ui` aplica a cor de fundo nativa.

## 9. Inicialização ✅

`RootLayout` → `SafeAreaProvider` → `ThemeProvider` → `DatabaseProvider` (abre os dois bancos e carrega as preferências) → fontes → pilha de navegação. Enquanto carrega, mostra o símbolo V sobre o fundo do onboarding. Se a abertura do banco falhar, mostra uma mensagem amigável (e o erro técnico somente em desenvolvimento).

## 10. Data editorial ✅

`editorialDate()` usa a data local do aparelho (D-012). `cycleIndex()` mantém o ciclo ancorado em 26/11/2026, aceitando datas anteriores.

## 11. Qualidade e segurança

- `npm run verify` = typecheck (app e testes) + lint + testes.
- `.gitignore` na raiz bloqueia `.env`, chaves, certificados, keystores, credenciais Google/Firebase e `node_modules`. `.env.example` documenta apenas variáveis públicas.
- Logs sem conteúdo do diário. Sem analytics (D-016 pendente).

## 12. Migração do protótipo

| Item do protótipo | Destino | Situação |
| --- | --- | --- |
| `dist/bible.js` | `assets/db/bible-blivre-2018.db` via script | ✅ |
| `ERRATA-BIBLIA.md` | `scripts/data/errata-blivre-2018.json` + tabela `text_changes` | ✅ |
| Códigos de livro (`JOH`, `SOL`…) | USFM em `books.json`, com `prototypeCode` preservado | ✅ |
| Tokens CSS | `src/theme/` | ✅ |
| Imagens WebP | `assets/images/` | ✅ copiadas |
| `plainVerse` | `features/bible/verseText.ts` | ✅ |
| `dist/devotionals.js` | `src/content/devotionals.json` | 🔜 Etapa 3 |
| `plans` de `app.js` | `src/content/plans.json` | 🔜 Etapa 5 |
| Plano anual | `features/plans/annual.ts` | 🔜 Etapa 5 |
| Busca por referência | `features/bible/search.ts` | 🔜 Etapa 2 |
| `sync.js` / `sync.sql` | Substituídos pela sincronização por entidade | 🔜 |
