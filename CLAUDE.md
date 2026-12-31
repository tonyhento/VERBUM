# CLAUDE.md — Instruções permanentes do VERBUM

Este arquivo orienta qualquer sessão de desenvolvimento do VERBUM. Leia-o antes de qualquer alteração e consulte a documentação em `docs/` para detalhes.

## O que é o VERBUM

Aplicativo web instalável (PWA) para Android, iPhone e computador, publicado em `/app` (D-075; substitui o APK da D-053), de leitura bíblica, devocional diário e diário espiritual, em português brasileiro, gratuito, sem anúncios, com abordagem cristã protestante interdenominacional e cânon de 66 livros.

Visão completa: [docs/PRODUCT_BRIEF.md](docs/PRODUCT_BRIEF.md).

## Princípios inegociáveis

1. A Bíblia é sempre gratuita e acessível sem cadastro. Nenhuma tela essencial pode exigir conta.
2. O modo visitante funciona integralmente com dados locais, sem depender do Supabase.
3. Sem anúncios, sem assinaturas, sem rede social, sem IA conversacional na versão 1.0.
4. Texto bíblico, comentários e interpretações são visual e estruturalmente distintos.
5. O texto das Escrituras nunca é alterado por motivo doutrinário. Correções tipográficas seguem o processo em [docs/CONTENT_AND_LICENSING.md](docs/CONTENT_AND_LICENSING.md).
6. Só se usam traduções e conteúdos com licença verificada e atribuição correta.
7. Dados espirituais privados (diário, orações, anotações, grifos) pertencem ao usuário, ficam isolados por conta (RLS) e nunca são compartilhados publicamente.
8. Nenhuma credencial secreta (service role, client secret do Google) no app cliente. Apenas a chave publicável do Supabase.
9. Constância sem culpa: nada de rankings, sequências punitivas ou mensagens manipulativas de retenção.
10. Nenhuma funcionalidade fora do escopo aprovado sem aprovação explícita. Escopo excluído: [docs/PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md#escopo-excluído).

## Stack (aprovada — D-001, D-009, D-013, D-021)

Expo SDK 58 (React Native 0.88, React 19.3) · TypeScript estrito · Expo Router (rotas em `app/src/app/`) · expo-sqlite (Bíblia somente leitura + banco do usuário) · Zustand · Lucide React Native · expo-font com Source Serif 4. Etapa 6: Supabase (`@supabase/supabase-js`), expo-secure-store, `@react-native-google-signin/google-signin` e expo-dev-client (builds EAS, D-064). Configurações (D-067): expo-notifications para os lembretes locais.

Detalhes: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) e [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md).

## Estrutura do repositório

```
VERBUM/
├─ CLAUDE.md · README.md
├─ docs/                     ← documentação permanente
├─ prototype/                ← protótipo web original (somente referência; NÃO editar)
├─ supabase/                 ← migrações SQL, config do CLI e testes de RLS (Etapa 6)
└─ app/                      ← aplicativo Expo
   ├─ src/app/               ← rotas (Expo Router)
   ├─ src/components/        ← componentes do design system
   ├─ src/features/          ← regras por domínio (bible, devotional…)
   ├─ src/theme/             ← design tokens
   ├─ src/database/ · src/repositories/ · src/state/ · src/hooks/
   ├─ src/services/ · src/types/ · src/utils/
   ├─ assets/ · scripts/ · tests/
```

Estrutura completa e regras de camadas: [docs/ARCHITECTURE.md §3](docs/ARCHITECTURE.md).

## Regras de desenvolvimento

- **Trabalhe em etapas** conforme [docs/ROADMAP.md](docs/ROADMAP.md). Não implemente etapas futuras por antecipação.
- **Antes de alterar arquivos importantes:** entenda o contexto, mapeie dependências, avalie impactos e preserve o que já funciona.
- **Nunca declare uma funcionalidade concluída sem evidência** (teste automatizado ou roteiro manual executado). Atualize [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) com o status real: `Implementado`, `Parcial`, `Simulado`, `Pendente`, `Bloqueado`.
- **Não simule integrações.** Login Google e sincronização só aparecem como disponíveis quando configurados de verdade; caso contrário, a UI informa que não estão disponíveis.
- **Registre decisões** em [docs/DECISIONS.md](docs/DECISIONS.md) com status `Aprovada`, `Proposta` ou `Rejeitada`.
- **Dependências:** instale só o necessário, via `npx expo install` quando houver versão compatível com o SDK. Justifique cada nova dependência em DECISIONS.md.
- **Design:** siga [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). Use `useTheme()` e os tokens de `app/src/theme/`; nunca cores ou tamanhos soltos nos componentes. Todo texto passa por `AppText`. Não redesenhe telas aprovadas do protótipo sem aprovação.
- **Tema (D-010, D-067):** claro é o padrão; escuro e automático em Configurações. Toda cor vem de `useTheme()`; nada de cores fixas fora de `src/theme/` (exceto ilustrações).
- **Decisões pendentes** (ex.: D-019 licença, D-020 orações) não podem ser tratadas como concluídas nem expostas como definitivas na interface.
- **Conteúdo espiritual:** os devocionais vêm de `app/src/content/devotionals.json`, gerado por `npm run build:devotionals` a partir do protótipo. Não edite títulos, reflexões nem invente orações, introduções ou perguntas; campos ausentes ficam `null` com status de revisão (D-038). Texto bíblico nunca vai para arquivos editoriais: é sempre lido do SQLite.
- **Dados pessoais:** grifos, favoritos, anotações, Diário e progresso passam pelos repositórios (`useRepositories`) e pelo SQLite; o Zustand só sinaliza mudanças (`useUserDataStore.bump`). Ações de versículo usam `useVerseActions` — não crie sistemas paralelos.
- **Testes de integração:** use `until()` (tests/helpers) para esperar o banco; nunca `waitFor(async …)`.
- **Transações:** use `exclusive(db, …)` (`app/src/database/exclusive.ts`), nunca `db.withExclusiveTransactionAsync` direto nos repositórios.
- **Explorar:** catálogo em `src/content/explore.json` e `plan-biblia-em-um-ano.json` (`npm run build:explore`); progresso só em `content_*` via `createContentRepository`. Não invente jornadas, estudos, objetivos ou orações.
- **Nuvem (Etapa 6):** o app só conhece `EXPO_PUBLIC_SUPABASE_URL` e a publishable key (via `.env.local`, nunca versionado). Jamais coloque secret key, service_role, senha do banco ou segredo OAuth no app ou em arquivos versionados. Toda tabela local nova precisa ser classificada em `app/src/cloud/entities.ts`; toda tabela remota nova entra em `supabase/migrations/` (nunca editar migração já aplicada), na lista `personal_tables` (RLS + permissões) e em `database.types.ts`, e os testes `supabase/rls-tests/run-local-postgres.sh` e `npm test` precisam passar. Mensagens de erro do servidor nunca vão para logs (`describeCloudError`). Nada específico do iOS ou da Apple (D-053). Sessão: só pelo `createSessionManager` (`cloud/session.ts`) e pelo `useAuthStore`; tokens só no armazenamento seguro, nunca em log, SQLite ou Zustand. Uma forma de entrar só é ligada em `features/account/methods.ts` quando estiver configurada e testada de verdade. **Google (D-062):** só pelo `createGoogleSignIn` (`cloud/googleSignIn.ts`), com ID token entregue ao `signInWithIdToken` e sessão passada ao `completeSignIn`; o app só conhece `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (o segredo `GOCSPX-…` fica só no painel do Supabase); só escopos básicos, sem `offlineAccess`; nunca ligar "Skip nonce check" nem desativar verificação de token; não adicionar o config plugin do Google nem Firebase ao `app.json`. **Builds (D-064):** EAS, perfis `development` e `preview` em `app/eas.json`; variáveis `EXPO_PUBLIC_*` cadastradas no EAS (nunca `secret`); o login nativo não roda no Expo Go.
- **Lumi (D-065):** a ovelhinha do VERBUM (Cristo é o Bom Pastor; a Lumi representa o cristão na caminhada com Ele, Sl 119:105). Diário, Favoritos, Anotações e Grifos usam `<EmptyState art="…">` com os PNGs de `app/assets/images/lumi/` (a esfera já vem na arte). Tela opcional `src/app/lumi.tsx`, aberta pelo Perfil → Sobre. O ícone do app continua só com o V.
- **Ovelha (D-060):** só em estados vazios e onboarding, via `<EmptyState mascot="…">`. Camadas em `app/assets/mascot/`; depois de editar, rode `npm run build:mascot` (nunca edite `layers.ts` à mão). Animações em `src/components/mascot/poses.ts`; o componente respeita "Reduzir movimento". Pose nova ou uso novo só com aprovação.
- **Navegação (D-058):** 3 abas — Início, Bíblia, Perfil. Diário, Caminhada e Explorar são telas da pilha (`src/app/diario.tsx`, `caminhada.tsx`, `explorar.tsx`) abertas pelo Perfil; não volte a criar abas para elas sem decisão nova.
- **Acessibilidade:** alvos de toque ≥ 44 pt, rótulos de acessibilidade em todo controle, suporte a tamanho de fonte do sistema, contraste AA.
- **Textos de interface** em português brasileiro, tom acolhedor, frases curtas, sem jargão.
- **Datas:** a data editorial (devocional do dia, palavra do dia) é a data local do aparelho (D-012).

## Regras de negócio essenciais

- Referência bíblica canônica: `LIVRO.CAPÍTULO.VERSÍCULO` com códigos USFM (ex.: `GEN.41.5`). Todo grifo, favorito, anotação ou registro do diário guarda a referência canônica. Identificadores do protótipo (`JOH-3/16`, `salmo23`) são convertidos por `features/bible/legacy.ts`.
- O texto bíblico nunca é alterado por código nem para resolver indexação; correções só pela errata versionada (D-018).
- Todo dado pessoal pertence a uma identidade local (`owner_id`: `guest` ou UUID da conta — D-025). Nunca leia ou grave dados pessoais sem a identidade ativa.
- O SQLite é a fonte da verdade. Stores Zustand apenas espelham o banco para as telas.
- Colchetes editoriais da Bíblia Livre ficam no dado e são ocultados na exibição (o conteúdo interno aparece como texto normal).
- Adicionar um versículo ao diário preserva referência + texto do versículo + espaço para reflexão. Grifar e adicionar ao diário são independentes.
- Plano "Bíblia em um ano": 1.189 capítulos em 365 dias, na ordem canônica; o dia só avança quando todos os capítulos do dia forem marcados; marcação apenas no dia atual.
- Ao conectar uma conta, os dados de visitante só são enviados mediante importação explícita do usuário. Falhas de rede nunca apagam dados locais nem rascunhos.
- Créditos e licenças ficam em Perfil → Fontes, licenças e créditos, nunca nas telas principais.

## Comandos (na pasta `app/`)

```
npm run start:go     # servidor para o Expo Go
npm run start:dev    # servidor para o build de desenvolvimento (login Google)
npm run verify       # typecheck + lint + testes — obrigatório antes de concluir qualquer tarefa
npm run typecheck
npm run lint
npm test
npm run doctor       # expo-doctor (precisa de internet)
npm run build:bible  # regenera assets/db/bible-blivre-2018.db (Node 22.13+)
npm run build:errata # regenera scripts/data/errata-blivre-2018.json
npm run build:web    # gera ../publicar (site na raiz + app web em /app, D-072)
npm run build:mascot # regenera src/components/mascot/layers.ts a partir de assets/mascot/*.svg
```

Nos testes com Testing Library 14, `render` e `fireEvent` são assíncronos: use sempre `await`.

Instale dependências sempre com `npx expo install <pacote>` e registre a justificativa em DECISIONS.md. Leia `app/AGENTS.md` (orientações oficiais do Expo SDK 58) antes de usar APIs do Expo.

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [PRODUCT_BRIEF](docs/PRODUCT_BRIEF.md) | Visão, público, princípios |
| [PRODUCT_REQUIREMENTS](docs/PRODUCT_REQUIREMENTS.md) | Requisitos por área, escopo excluído |
| [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md) | Tokens, tipografia, componentes, imagens |
| [ARCHITECTURE](docs/ARCHITECTURE.md) | Stack, módulos, camadas, sincronização |
| [DATABASE_SCHEMA](docs/DATABASE_SCHEMA.md) | SQLite local e PostgreSQL/RLS |
| [USER_FLOWS](docs/USER_FLOWS.md) | Fluxos de usuário |
| [ROADMAP](docs/ROADMAP.md) | Etapas de implementação |
| [DECISIONS](docs/DECISIONS.md) | Registro de decisões |
| [IMPLEMENTATION_STATUS](docs/IMPLEMENTATION_STATUS.md) | O que existe, de fato |
| [TESTING](docs/TESTING.md) | Estratégia e roteiros de teste |
| [CONTENT_AND_LICENSING](docs/CONTENT_AND_LICENSING.md) | Bíblia, devocionais, imagens, licenças |
| [ASSET_INVENTORY](docs/ASSET_INVENTORY.md) | Inventário de imagens, fontes, ícones e conteúdo, com status de verificação |
