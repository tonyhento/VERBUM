# VERBUM — Arquitetura

**Status:** proposta técnica (D-001 a D-008 em [DECISIONS.md](DECISIONS.md)). Nada aqui está implementado ainda.

## 1. Avaliação da stack proposta

| Peça | Avaliação | Observação |
| --- | --- | --- |
| React Native + Expo | ✅ Adequado | Um código para Android e iOS, builds na nuvem (EAS), atualizações OTA. Usar o SDK estável no momento da criação (a documentação oficial está no SDK 58). |
| TypeScript | ✅ | `strict: true`. |
| Expo Router | ✅ | Rotas por arquivo, deep links (`verbum://biblia/GEN.41`) úteis para compartilhar e para notificações. |
| SQLite (`expo-sqlite`) | ✅ Essencial | Bíblia como banco pré-construído (somente leitura) + banco do usuário. FTS5 vem habilitado por padrão no Android e iOS, o que resolve a busca por palavra offline. |
| Supabase (Auth + PostgreSQL + RLS) | ✅ | O protótipo já tem SQL com RLS correto. Proposta: trocar o "blob JSON único" por tabelas por entidade (ver §6). |
| Google OAuth | ✅ com ressalva | Exige development build (não roda no Expo Go). Na App Store, login social exige uma alternativa equivalente (Guideline 4.8) — ver D-005. |
| Gerenciamento de estado | Zustand (proposta) | Pequeno, sem boilerplate. Dados persistentes ficam no SQLite; Zustand guarda só estado de sessão/UI e preferências em memória. |
| Animações | `react-native-reanimated` + `react-native-gesture-handler` | Já fazem parte do template Expo. |

Dependências mínimas previstas (cada uma justificada em DECISIONS.md antes de instalar):

`expo-router`, `expo-sqlite`, `expo-font`, `expo-haptics`, `expo-clipboard`, `expo-sharing` (ou `Share` do RN), `expo-localization`, `expo-notifications` (Etapa 7), `react-native-reanimated`, `react-native-gesture-handler`, `react-native-safe-area-context`, `zustand`, `@supabase/supabase-js` (Etapa 6), `@react-native-google-signin/google-signin` e `expo-apple-authentication` (Etapa 6, se aprovados).

Ferramentas de desenvolvimento: ESLint, Prettier, Jest + `jest-expo`, React Native Testing Library, Maestro (E2E).

## 2. Princípios

1. **Local primeiro.** O SQLite do aparelho é a fonte da verdade para o usuário. A nuvem é uma cópia sincronizada, nunca um requisito.
2. **Camadas claras.** UI → hooks de feature → repositórios → banco. Componentes nunca fazem SQL nem chamam o Supabase.
3. **Conteúdo separado de dados do usuário.** Bíblia e conteúdo editorial são somente leitura e versionados; dados do usuário são graváveis e sincronizáveis.
4. **Referência canônica** `BOOK.C.V` (códigos USFM) em todo o sistema.
5. **Feature modules.** Cada área do produto tem pasta própria com componentes, hooks, repositório e testes.

## 3. Estrutura de pastas proposta

```
app/                          ← projeto Expo
├─ app/                       ← rotas (Expo Router)
│  ├─ _layout.tsx             ← providers: tema, banco, sessão
│  ├─ (onboarding)/
│  │  ├─ welcome.tsx
│  │  ├─ name.tsx
│  │  └─ setup.tsx            ← etapas opcionais
│  ├─ (tabs)/
│  │  ├─ _layout.tsx          ← tab bar: Início, Bíblia, Explorar, Diário, Caminhada
│  │  ├─ index.tsx            ← Início
│  │  ├─ biblia/
│  │  │  ├─ index.tsx         ← livros + busca
│  │  │  ├─ [book].tsx        ← capítulos
│  │  │  └─ [book]/[chapter].tsx ← leitor
│  │  ├─ explorar/
│  │  │  ├─ index.tsx
│  │  │  └─ [planId]/...      ← jornada, estudo, plano anual
│  │  ├─ diario/
│  │  │  ├─ index.tsx
│  │  │  ├─ novo.tsx
│  │  │  └─ [entryId].tsx
│  │  └─ caminhada.tsx
│  ├─ devocional/[date].tsx   ← fluxo em 4 etapas (modal em pilha)
│  ├─ busca.tsx
│  └─ perfil/
│     ├─ index.tsx
│     ├─ leitura.tsx, aparencia.tsx, notificacoes.tsx, conta.tsx
│     ├─ privacidade.tsx, termos.tsx, sobre.tsx
│     └─ creditos.tsx
├─ src/
│  ├─ theme/                  ← tokens (cores claro/escuro, tipografia, espaço, raio, movimento)
│  ├─ components/             ← componentes base do design system
│  ├─ features/
│  │  ├─ bible/               ← leitor, seleção de versículo, busca, grifos, favoritos, anotações
│  │  ├─ devotional/
│  │  ├─ journal/
│  │  ├─ plans/               ← jornadas, estudos, Bíblia em um ano
│  │  ├─ journey/             ← Caminhada: progresso, calendário, indicadores
│  │  ├─ profile/
│  │  ├─ auth/
│  │  └─ sync/
│  ├─ db/
│  │  ├─ bible.ts             ← acesso ao bible.db (somente leitura)
│  │  ├─ user.ts              ← abertura e migrações do user.db
│  │  ├─ migrations/
│  │  └─ repositories/        ← highlights, favorites, notes, journal, progress, settings, outbox
│  ├─ content/                ← devocionais, jornadas, estudos (JSON versionado)
│  ├─ lib/
│  │  ├─ reference.ts         ← parse/format de referências (Jo 3:16 ⇄ JHN.3.16)
│  │  ├─ editorialDate.ts     ← data editorial e virada do dia
│  │  ├─ verseText.ts         ← remoção de colchetes editoriais
│  │  └─ ids.ts               ← UUID v7
│  └─ services/supabase.ts    ← cliente (somente chave publicável)
├─ assets/
│  ├─ db/bible-blivre-2018.db
│  ├─ images/                 ← capas e ovelha (preservadas do protótipo)
│  └─ fonts/
├─ scripts/
│  ├─ build-bible-db.ts       ← fonte oficial + errata → bible.db + checksum
│  └─ migrate-prototype-content.ts ← devotionals.js → JSON
├─ supabase/
│  ├─ migrations/
│  └─ functions/delete-account/
└─ e2e/                       ← fluxos Maestro
```

## 4. Dados de conteúdo (somente leitura)

- **Bíblia**: `bible-blivre-2018.db` gerado por script a partir do texto de origem + errata do VERBUM. Contém livros, versículos e tabela FTS5 (texto sem colchetes e sem acentos para busca). Copiado do pacote do app na primeira abertura (`SQLiteProvider` com `assetSource`). Uma nova versão do arquivo substitui a anterior sem tocar no banco do usuário.
- **Devocionais, jornadas, estudos**: JSON tipado em `src/content/`, validado em teste (toda referência precisa existir no banco bíblico).

## 5. Dados do usuário (local)

`user.db` com migrações numeradas. Toda tabela sincronizável tem `id` (UUID v7), `created_at`, `updated_at`, `deleted_at` (exclusão lógica) e `sync_state` (`clean` | `dirty`). Esquema em [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).

Preferências simples (tema, tamanho da fonte, nome) ficam na tabela `settings`.

## 6. Sincronização (proposta — D-007)

O protótipo sincroniza um único documento JSON por usuário (`verbum_sync.payload`, até 4 MB) com merge em três vias. Funciona para um protótipo, mas no app real traz limites: todo o diário trafega a cada alteração, conflitos de texto viram sobrescrita e a exclusão de dados por categoria fica difícil.

Proposta para o app nativo:

1. Uma tabela por entidade no Postgres, espelhando o SQLite, todas com `user_id` e RLS `auth.uid() = user_id`.
2. **Push:** registros `dirty` são enviados em lote (`upsert`) com `updated_at` do cliente.
3. **Pull:** busca registros com `server_updated_at > último cursor` (coluna mantida por trigger no servidor).
4. **Conflitos:** último a escrever vence por registro, exceto texto do diário: se ambos os lados editaram desde a última sincronização, mantém-se a versão remota e a local vira um registro "cópia em conflito", sem perda.
5. **Exclusões** via `deleted_at` (tombstones), purgadas depois de 90 dias.
6. **Gatilhos:** ao abrir o app, ao voltar ao primeiro plano, após alterações (debounce) e quando a rede volta.
7. **Visitante → conta:** os dados locais continuam no aparelho; o app oferece "Importar meus dados deste aparelho" e só envia após confirmação.
8. **Troca de conta:** dados de cada conta ficam separados por `owner_id` local (`guest` ou o UUID do usuário). Sair da conta não apaga os dados de visitante.

## 7. Autenticação

- `supabase-js` com sessão persistida em armazenamento local do `expo-sqlite` (kv-store), sem segredos.
- Google: login nativo (ID token) + `supabase.auth.signInWithIdToken`. O client secret fica só no painel do Supabase.
- Conta própria e/ou Apple: conforme D-004 e D-005.
- Sem Supabase configurado, as opções de conta aparecem desativadas com explicação; o app segue funcional.
- Exclusão de conta: Edge Function `delete-account` que valida o JWT e remove o usuário com a service role **no servidor**.

## 8. Data editorial

`editorialDate(now)` calcula a data do devocional no fuso definido em D-012 (protótipo: `America/Cuiaba`). O devocional do dia é `devocionais[(diasDesde(2026-11-26) mod N)]`, preservando o ciclo do protótipo. A tela revalida a data ao voltar ao primeiro plano.

## 9. Qualidade e segurança

- ESLint + TypeScript sem erros em todo commit.
- Nenhuma chave secreta no repositório (`.env` com apenas `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
- Logs sem conteúdo do diário.
- Sem analytics de terceiros até decisão (D-016).

## 10. Migração do protótipo

| Item do protótipo | Destino |
| --- | --- |
| `dist/bible.js` | Fonte provisória do `build-bible-db.ts` até obter o arquivo oficial (D-003) |
| `dist/devotionals.js` | `src/content/devotionals.json` (+ etapa de Oração a escrever) |
| `plans` em `app.js` | `src/content/plans.json` |
| Lógica do plano anual | `features/plans/annual.ts` (mesmo algoritmo de distribuição, com testes) |
| `plainVerse` | `lib/verseText.ts` |
| `passageResults` | `features/bible/search.ts` (ampliado para versículo e palavra) |
| `sync.js` (merge) | Substituído pela sincronização por entidade |
| `supabase/sync.sql` | Referência de RLS; nova migração por entidade |
| Imagens WebP | `assets/images/` |
| Tokens CSS | `src/theme/` |
| Chaves `salmo23`, `joao1`, `mateus6` | Normalizadas para `PSA.23`, `JHN.1`, `MAT.6` (atenção: o protótipo usa `JOH` para João; o padrão USFM é `JHN`) |

Dados de usuários no `localStorage` do protótipo web não migram automaticamente para o app (ver D-015).
