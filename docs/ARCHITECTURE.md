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
├─ CLAUDE.md · README.md · .gitignore · .gitattributes
├─ docs/                          documentação permanente (inclui ASSET_INVENTORY.md)
├─ prototype/                     protótipo web original (somente consulta)
│  ├─ dist/  supabase/  BRIEFING-EXPO.md  ERRATA-BIBLIA.md
│  ├─ README.md                   como abrir o protótipo
│  └─ CHECKSUMS.sha256            integridade dos arquivos originais
└─ app/                           aplicativo Expo
   ├─ app.json · package.json · tsconfig.json · eslint.config.js · .prettierrc.json · .env.example
   ├─ AGENTS.md                   orientações oficiais do template Expo SDK 58
   ├─ assets/
   │  ├─ db/bible-blivre-2018.db  banco bíblico gerado (7,6 MB, FTS5)
   │  ├─ images/                  as 5 imagens aprovadas do protótipo (cópias idênticas)
   │  └─ *.png                    ícones PROVISÓRIOS gerados a partir do V
   ├─ scripts/                    MANUTENÇÃO E GERAÇÃO DE DADOS (Node.js 22.13+)
   │  ├─ build-bible-db.mjs       fonte → SQLite validado + manifesto + relatório
   │  ├─ extract-errata.mjs       ERRATA-BIBLIA.md → JSON auditável
   │  ├─ data/errata-blivre-2018.json
   │  └─ reports/bible-validation-report.{md,json}
   ├─ src/
   │  ├─ app/                     ROTAS E NAVEGAÇÃO (Expo Router)
   │  │  ├─ _layout.tsx           provedores (área segura, tema, bancos, fontes), pilha raiz, erro de inicialização
   │  │  ├─ (tabs)/               5 áreas: index (Início), biblia, explorar, diario, caminhada
   │  │  ├─ (auth)/entrar.tsx     entrada da autenticação (estrutura; modal)
   │  │  ├─ perfil.tsx            perfil contextual (avatar)
   │  │  ├─ configuracoes.tsx     configurações (estrutura)
   │  │  ├─ livro/[book].tsx      grade de capítulos de um livro
   │  │  ├─ leitura/[book]/[chapter].tsx  leitor em tela cheia (D-034), ações do versículo
   │  │  ├─ busca.tsx             busca: referência, livros e texto (D-035)
   │  │  ├─ devocional/[date].tsx experiência imersiva do devocional (sem abas)
   │  │  ├─ catalogo/[id].tsx     devocional pelo catálogo (mesmo fluxo, progresso separado)
   │  │  ├─ categoria/[slug].tsx  jornadas · estudos · planos · devocionais
   │  │  ├─ conteudo/[id].tsx · conteudo/[id]/etapa/[step].tsx  jornada/estudo e etapa
   │  │  ├─ plano/[id].tsx · plano/[id]/dia/[day].tsx  plano de leitura e dia
   │  │  ├─ explorar-busca.tsx · salvos.tsx  busca local e conteúdos salvos
   │  │  ├─ favoritos.tsx · grifos.tsx · anotacoes.tsx  listas pessoais paginadas
   │  │  ├─ registro/[id].tsx     consulta de um registro do Diário
   │  │  └─ +not-found.tsx
   │  ├─ components/              COMPONENTES DE INTERFACE (design system, 25, incl. BottomSheet)
   │  ├─ features/                REGRAS POR DOMÍNIO
   │  │  ├─ bible/                books.json, books, reference, referenceQuery, legacy, search,
   │  │  │                        verseText, selection, navigation, quote
   │  │  │  └─ components/        componentes da Bíblia: VerseItem, ChapterGrid, AppearanceSheet,
   │  │  │                        PassagePickerSheet, VerseActionsPanel, NoteEditorSheet,
   │  │  │                        JournalSheet, PassageCard, PersonalList, HighlightedText
   │  │  └─ devotional/           editorialDate (D-012), content (30 devocionais, capas), week
   │  │     │                     (semana e saudação), navigation, journalOrigin
   │  │     └─ components/        WeekCalendar, StepIndicator, DevotionalCard, DevotionalSteps
   │  │                           (Palavra, Leitura, Reflexão, Oração, encerramento), JournalNoteBox
   │  ├─ content/                 CONTEÚDO EDITORIAL VERSIONADO (gerado por scripts): devotionals.json,
   │  │                           explore.json (jornadas e estudos), plan-biblia-em-um-ano.json
   │  ├─ features/explore/        catalog (tipos, busca local, rótulos), navigation, identity,
   │  │                           useExploreState; components/ExploreCards
   │  ├─ theme/                   DESIGN TOKENS: colors, typography, metrics, fonts, ThemeProvider
   │  ├─ database/                BANCOS: abertura, migrações, DatabaseProvider, manifesto do banco bíblico
   │  ├─ repositories/            REPOSITÓRIOS: bible, owner, settings, annotations (grifos,
   │  │                           favoritos, anotações), reading (posição, histórico, lidos), journal,
   │  │                           devotional (sessões por data, D-040), content (participação, etapas,
   │  │                           salvos e histórico, D-044)
   │  ├─ state/                   ESTADO GLOBAL (Zustand): preferências (espelho do SQLite), toast,
   │  │                           userData (sinal de "dados mudaram"; não guarda dados)
   │  ├─ hooks/                   HOOKS: useBibleMeta, useRepositories, useAsyncData, usePagedList, useVerseTexts
   │  ├─ services/                SERVIÇOS do aparelho: share (copiar/compartilhar), feedback (háptica)
   │  ├─ types/                   TIPOS: bible, settings, userData
   │  └─ utils/                   UTILITÁRIOS: datas, texto, ids (UUID v7)
   └─ tests/                      TESTES (Jest + Testing Library)
      ├─ unit/                    funções puras, tema, fontes, store
      ├─ data/                    banco bíblico, relatório, repositórios, banco do usuário, abertura
      ├─ components/              componentes base
      ├─ integration/             app inteiro: rotas reais + bancos SQLite reais
      ├─ helpers/                 adaptador node:sqlite com a API do expo-sqlite; harness do app; `until`; stub de assets
      └─ tsconfig.json
```

Regra das rotas: tudo em `src/app/` é tela. Código que não é tela fica fora dessa pasta.

Importações usam o alias `@/` para `src/` (ex.: `import { useTheme } from '@/theme'`).

Dependência entre camadas: `app/` → `components/`, `hooks/`, `state/` → `repositories/` → `database/`. `features/` e `utils/` são funções puras usadas por todas as camadas. `components/` nunca importa `repositories/` ou `database/`. Os componentes de `features/bible/components/` também não: recebem dados e ações por propriedades; quem consulta o SQLite são as telas, pelos hooks.

Leitura dos dados pessoais: as telas consultam o SQLite pelos repositórios (`useRepositories`, ligado à identidade ativa). Depois de uma alteração, a tela chama `bump()` em `state/userDataStore`, e as telas abertas recarregam do banco. O Zustand só carrega esse sinal, nunca os dados (D-009).

## 4. Dados de conteúdo (somente leitura) ✅

- `scripts/build-bible-db.mjs` lê `prototype/dist/bible.js` e executa 18 verificações antes e depois de gravar: chaves duplicadas no texto-fonte (leitor próprio, porque o JavaScript descarta duplicatas em silêncio), ordem canônica, 66 livros, 1.189 capítulos, 31.102 versículos, sequências contínuas, textos vazios, referências duplicadas após a normalização, colchetes balanceados, errata presente, ambiguidades de abreviação, texto gravado idêntico à fonte byte a byte, `integrity_check`, busca com e sem acento, colchetes ignorados na busca e índices.
- Qualquer falha interrompe a geração. O texto bíblico nunca é modificado pelo script.
- Tabelas: `books` (com `legacy_code` do protótipo), `book_aliases` (resolução explícita de Jó × João), `chapters`, `verses`, `legacy_ids` (`salmo23`, `joao1`, `mateus6`), `text_changes` (errata) e `verses_fts` (FTS5 sem cópia do texto, `remove_diacritics 2`).
- Saídas: o banco, `src/database/bible-db-manifest.json` (build ID e SHA-256) e o relatório `scripts/reports/bible-validation-report.md` / `.json` com origem, versão e hashes da fonte, da errata e do banco.
- Geração determinística: duas execuções produzem o mesmo SHA-256.
- No app, `openBibleDatabase()` copia o banco empacotado para o aparelho na primeira execução, recopia quando o build ID muda e abre com `PRAGMA query_only`.
- Consultas em `repositories/bibleRepository.ts`: metadados, livros, aliases, capítulos, capítulo completo, versículo, busca textual (FTS5) e contagem de resultados.
- Pendências obrigatórias antes da publicação: comparação integral com o arquivo oficial do eBible (D-003) e confirmação da licença (D-019).

## 5. Dados do usuário (local) ✅

`verbum-user.db`, independente do banco bíblico.

- **Versionamento:** `PRAGMA user_version` registra a última migração; cada migração roda uma vez, em ordem, numa transação exclusiva (falha = nada gravado). Migrações publicadas nunca são editadas.
- **Migração 1:** `settings` (chave/valor).
- **Migração 2 (D-025):** `owners` (visitante `guest` criado automaticamente; contas futuras pelo UUID) e `owner_settings` (preferências por identidade). Move nome e tamanho da fonte do visitante para `owner_settings`; `settings` passa a guardar só o que é do aparelho (tema, `activeOwnerId`).
- **Identidade ativa:** `ownerRepository.getActiveOwner()`; `activate()` registra e ativa uma identidade numa transação.
- **Zustand não persiste nada:** `preferencesStore` carrega do SQLite na abertura e grava no SQLite a cada alteração.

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

`RootLayout` → `SafeAreaProvider` → `ThemeProvider` → `DatabaseProvider` (abre os dois bancos, identifica a identidade ativa e carrega as preferências) → fontes → pilha de navegação.

- Enquanto carrega: símbolo V sobre o fundo do onboarding.
- Se a abertura falhar: `ErrorState` com mensagem calma ("Seus dados continuam guardados neste aparelho"), botão **Tentar novamente** e o erro técnico apenas em desenvolvimento.
- Se as fontes falharem: o app segue com a fonte do sistema.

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
| `dist/devotionals.js` | `src/content/devotionals.json` via `scripts/build-devotionals.mjs` | ✅ |
| `plans` e `reflections` de `app.js` | `src/content/explore.json` via `scripts/build-explore.mjs` | ✅ |
| Plano anual (`annualDays`) | `src/content/plan-biblia-em-um-ano.json` (validado) | ✅ |
| Plano anual | `features/plans/annual.ts` | 🔜 Etapa 5 |
| Busca textual offline (FTS5) | `features/bible/search.ts` + `bibleRepository.searchVerses` + `app/busca.tsx` | ✅ |
| Identificadores antigos (`JOH-3/16`, `salmo23`) | `features/bible/legacy.ts` + tabela `legacy_ids` | ✅ |
| Busca por referência digitada ("Jo 3:16") | `features/bible/referenceQuery.ts` | ✅ |
| `sync.js` / `sync.sql` | Substituídos pela sincronização por entidade | 🔜 |

## 13. Explorar e contratos para a Caminhada (Etapa 4)

Catálogo (só leitura, versionado) e progresso pessoal (SQLite, por identidade) ficam separados: o catálogo tem `contentVersion`, `editorialVersion` e `review`; o progresso guarda `content_version` na participação, então atualizar o catálogo não apaga histórico. Transações de escrita passam por `database/exclusive.ts` (uma por vez por conexão).

**Contratos para a Etapa 5 (Caminhada)** — `createContentRepository(db, ownerId)`:

| Dado | Chamada | Retorno |
| --- | --- | --- |
| Jornadas ativas / pausadas | `list({ kind: 'journey', status: ['active', 'paused'] })` | participações com `completedSteps` |
| Jornadas concluídas | `list({ kind: 'journey', status: ['completed'] })` | idem, com `completedAt` |
| Estudos iniciados / concluídos | `list({ kind: 'study', status: [...] })` | idem |
| Planos ativos | `list({ kind: 'plan', status: ['active', 'paused'] })` | idem (etapas = capítulos) |
| Leituras concluídas de um conteúdo | `completedSteps(kind, id)` | `Map<etapa, data>` |
| Jornada principal | `primaryJourney()` | participação ou `null` |
| Histórico de atividades | `activity(limit, offset)` | `started · paused · resumed · step_completed · step_uncompleted · completed · ended · restarted`, mais recentes primeiro |
| Progresso por conteúdo | `contentSteps(kind, id)` (catálogo) + `completedCount(kind, id)` | total e concluídas |
| Devocionais diários concluídos | `createDevotionalRepository(...).completedHistory()` / `completedCount()` | sessões por data (Etapa 3) |

Nada disso calcula sequências, metas ou atrasos: a Caminhada deve mostrar constância sem punição (princípio 9 do CLAUDE.md).
