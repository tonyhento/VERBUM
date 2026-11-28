# VERBUM — Status de implementação

**Atualizado em:** 28/11/2026 · **Etapa atual:** 1 (fundação técnica) — implementada; validação visual no aparelho pendente

Legenda: `Implementado` (com evidência de teste) · `Parcial` · `Simulado` · `Pendente` · `Bloqueado`.

## 1. App nativo (React Native + Expo)

### Etapa 1 — fundação técnica

| Item | Status | Evidência |
| --- | --- | --- |
| Repositório Git, protótipo em `prototype/` com SHA-256 conferidos | Implementado | Commits `chore: commit inicial…` e `chore: mover protótipo…`; `prototype/CHECKSUMS.sha256` |
| Projeto Expo SDK 58, TypeScript strict, Expo Router | Implementado | `npm run typecheck` sem erros |
| Dependências aprovadas (SQLite, Zustand, Lucide, expo-font, Source Serif 4) | Implementado | Versões do mapa do SDK 58 (`npx expo install`) |
| Design tokens (cores, tipografia, espaçamentos, raios, opacidades, elevações, ícones, movimento, layout) | Implementado | `src/theme/`; teste de contraste AA em 14 pares por tema |
| Tema escuro | Parcial | Tokens existem como proposta (D-010); não exposto na interface |
| Componentes base (17) | Implementado | `src/components/`; testes de Button, EmptyState, UpcomingCard |
| Navegação com 5 abas e barra flutuante do protótipo | Implementado | `src/app/(tabs)`; bundle Android/iOS gerado. **Validação visual no aparelho: pendente** |
| Cabeçalho com marca V e avatar → Perfil | Implementado | `AppHeader`, rota `perfil` |
| Banco bíblico SQLite com FTS5 e errata auditável | Implementado | `tests/data/bibleDatabase.test.ts` (66/1.189/31.102, SHA-256, 414 correções conferidas, busca "graca") |
| Abertura dos bancos no app (Bíblia + usuário com migrações) | Implementado | Tela Início lê João 3:16 e as contagens do banco local. **Execução no Expo Go: pendente de confirmação no aparelho** |
| Preferências locais (nome, tema, fonte do leitor) | Implementado | `tests/unit/preferencesStore.test.ts` (sem tela de edição ainda) |
| Data editorial local (D-012) | Implementado | `tests/unit/editorialDate.test.ts` |
| Ícone e favicon do app | Simulado (provisório) | Gerados a partir do símbolo V do protótipo; aguardam o logotipo vetorial oficial |
| `expo-doctor` | Parcial | 18 de 20 verificações aprovadas; as 2 restantes exigem acesso à API do Expo, bloqueado no ambiente usado. Rodar `npm run doctor` no computador |

Telas das abas mostram o título e um aviso "Etapa N" (`UpcomingCard`) — nenhuma funcionalidade é simulada.

### Etapas seguintes

| Área | Status | Observação |
| --- | --- | --- |
| Bíblia (leitura, busca, ações do versículo) | Pendente | Etapa 2 |
| Onboarding / Início / Devocional | Pendente | Etapa 3; orações dependem de D-020 |
| Diário | Pendente | Etapa 4 |
| Explorar / Caminhada | Pendente | Etapa 5 |
| Perfil completo / tema escuro | Pendente | Etapa 6; tema escuro depende de D-010 |
| Login (Apple, Google, e-mail com código) | Bloqueado | Supabase e credenciais não configurados (fora do escopo da Etapa 1) |
| Sincronização | Bloqueado | Supabase não configurado |
| Exclusão de conta | Bloqueado | Depende do Supabase |
| Créditos da Bíblia | Bloqueado | D-019 (licença a confirmar) |
| Publicação nas lojas | Bloqueado | Contas de desenvolvedor, identificadores, logotipo oficial e documentos legais |

## 2. Protótipo web (`dist/`) — referência

Tecnologia: HTML + CSS + JavaScript sem framework e sem etapa de build; dados embutidos em arquivos `.js`; persistência em `localStorage` (`verbum-v1`). Não há `package.json`, testes automatizados nem repositório Git.

| Funcionalidade | Situação no protótipo |
| --- | --- |
| Boas-vindas e modo visitante com nome | Real |
| Login Google | Real no código, **inativo**: `sync-config.js` vazio; a UI informa "aguarda a configuração" (não simula sucesso) |
| Sincronização Supabase (documento único, merge em três vias, RLS) | Real no código, **inativa** pelo mesmo motivo; nunca testada em produção (sem evidência) |
| Importação de dados de visitante | Real no código, inativa |
| Home: saudação, data, devocional, palavra do dia, continuar leitura, jornada, plano anual | Real |
| Calendário semanal | Ausente |
| Devocional (Para ler + Para refletir + concluir) | Real, mas sem etapas Palavra/Oração nem retomada |
| Bíblia: 66 livros, busca por livro/capítulo, grade de capítulos, leitor, tamanho da fonte | Real |
| Busca por versículo e por palavra | Ausente |
| Grifo (1 cor) e "Adicionar ao Diário" a partir do versículo | Real |
| Favoritos | Parcial — "salvar passagem" por capítulo |
| Copiar, compartilhar, anotação | Ausente |
| Explorar: 3 jornadas, 2 estudos, Bíblia em um ano, próximo passo | Real |
| Diário: criar, editar, excluir, rascunhos, passagens salvas, estado vazio com ovelha | Real |
| Orações como tipo de registro | Ausente |
| Caminhada | Ausente (o protótipo tem a aba Devocional no lugar) |
| Perfil: nome, sincronização, fontes e créditos | Real |
| Tema escuro, notificações, privacidade, termos, exclusão de conta | Ausente |
| Alto contraste (`prefers-contrast`) | Real |

### Inconsistências encontradas no protótipo

1. Licença da Bíblia citada como CC BY 4.0; o eBible mostra 3.0 BR numa página e "4.0 Brasil" em outra (CONTENT_AND_LICENSING.md §1.3).
2. Códigos de livro fora do padrão USFM em 11 livros; alias `jo` duplicado (Jó e João).
3. Chaves legadas `salmo23`, `joao1`, `mateus6` convivem com o formato `PSA-23`.
4. Na Home, o card de jornada está fixo em "Primeiros passos na fé".
5. O devocional usa sempre o fuso de Cuiabá (D-012).

## 3. Reaproveitamento

| Item | Reaproveitar? | Como |
| --- | --- | --- |
| Texto bíblico + errata | Sim | Fonte do banco SQLite (após D-003) |
| Devocionais (30) | Sim | JSON + nova etapa de Oração |
| Jornadas e estudos (5) + perguntas de reflexão | Sim | JSON |
| Algoritmo do plano anual | Sim | Portar para TypeScript com testes |
| Lógica de data editorial e rodízio de capas | Sim | `editorialDate.ts` |
| Remoção de colchetes, busca por referência | Sim | Portar e ampliar |
| Tokens visuais (cores, raios, tipografia, espaçamentos) | Sim | `src/theme/` |
| Textos de interface (microcopy) | Sim | Preservar tom e frases aprovadas |
| Imagens WebP | Sim | Após registrar procedência |
| SQL de RLS | Parcial | Padrão de políticas reaproveitado; tabela substituída se D-007 for aprovada |
| `sync.js` | Não | Lógica de documento único não se aplica ao modelo por entidade |
| Estrutura HTML/CSS, roteamento por hash | Não | Substituídos por componentes nativos e Expo Router |

## 4. Histórico de etapas

| Data | Etapa | Resultado | Evidência |
| --- | --- | --- | --- |
| 28/11/2026 | 0 — Diagnóstico | Documentação criada; dados bíblicos validados por script (66/1.189/31.102); divergência de licença identificada | Este documento e CONTENT_AND_LICENSING.md |
| 28/11/2026 | 1 — Fundação técnica | Git, protótipo preservado, projeto Expo SDK 58, tokens, componentes, 5 abas, banco bíblico, testes | `npm run verify`: typecheck e lint sem erros, 60 testes em 9 suítes aprovados; `expo export` Android e iOS concluído com o banco incluído |
