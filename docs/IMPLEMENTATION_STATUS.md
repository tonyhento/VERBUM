# VERBUM — Status de implementação

**Atualizado em:** 28/11/2026 · **Etapa atual:** 2 (Bible Experience) — em andamento. Etapa 1 concluída e validada em aparelho físico.

Legenda: `Implementado` (com evidência de teste) · `Parcial` · `Simulado` · `Pendente` · `Bloqueado`.

## 1. App nativo (React Native + Expo)

### Etapa 1 — fundação técnica

Situação: **concluída**.

| Evidência | Origem | Resultado |
| --- | --- | --- |
| Testes automatizados (100 testes, 16 suítes), TypeScript, lint | Automatizado | ✅ |
| Metro, `expo export` Android/iOS, SQLite via `node:sqlite` | Ambiente simulado | ✅ |
| Checklist de experiência inicial (19 itens) no Expo Go | **Aparelho físico — responsável pelo produto, 28/11/2026** | ✅ 19/19 aprovados |
| Primeiro teste no aparelho revelou abertura em `/entrar` (`GO_BACK` sem destino) | Aparelho físico | Corrigido (D-028) antes da aprovação |

| Item | Status | Evidência |
| --- | --- | --- |
| Git com commit inicial dos originais e protótipo em `prototype/` | Implementado | 6 commits; `prototype/CHECKSUMS.sha256` confere |
| Expo SDK 58, TypeScript strict, Expo Router | Implementado | Typecheck sem erros |
| Dependências aprovadas | Implementado | Ver ARCHITECTURE.md §1; `npm ls` sem conflitos |
| Design tokens (cores claro/escuro, tipografia, espaçamento, bordas, raios, opacidades, elevações, ícones, durações e curvas) | Implementado | `src/theme/`; contraste AA testado em 14 pares por tema |
| Tema escuro | Parcial | Tokens prontos e testados; não exposto (D-010 pendente) |
| Componentes fundamentais (Text, Button, IconButton, Card, Screen, Header, SectionHeader, Divider, TabBar, EmptyState, LoadingState, ErrorState) | Implementado | Testes de componentes e de integração |
| BottomSheet | Pendente | Adiado para a Etapa 2 (D-024) |
| Cinco áreas principais | Implementado | Teste de integração navega pelas 5 abas com as rotas reais |
| Rotas secundárias: perfil, configurações, autenticação | Implementado (estrutura) | Teste de integração abre `/perfil`, `/configuracoes` e `/entrar`; nenhuma autenticação simulada |
| Banco bíblico (script reproduzível, 18 verificações, relatório) | Implementado | `scripts/reports/bible-validation-report.md`; testes de dados |
| Banco do usuário com migrações e isolamento por identidade | Implementado | `tests/data/userDatabase.test.ts` |
| Inventário de recursos | Implementado | `docs/ASSET_INVENTORY.md` (5 imagens pendentes de verificação) |
| Ícones do app | Provisório | Gerados a partir do V; aguardam o logotipo oficial |

### Validação da Etapa 1 (28/11/2026)

| Pedido | Como foi validado | Resultado |
| --- | --- | --- |
| Inicialização do Expo | `expo start` (Metro) respondeu ao manifesto e compilou os pacotes de desenvolvimento Android (3.686 módulos) e iOS; `expo export` gerou os pacotes de produção (Hermes) das duas plataformas | ✅ Servidor e compilação. ⚠️ Abertura no Expo Go não verificada |
| Compilação TypeScript | `tsc --noEmit` (app e testes) | ✅ Sem erros |
| Lint | `expo lint` | ✅ Sem erros nem avisos |
| Navegação entre as cinco abas | Teste de integração com as rotas reais (`renderRouter`) | ✅ |
| Carregamento das fontes | Teste do mapa de fontes + app renderizado após o carregamento; 4 arquivos TTF incluídos nos pacotes exportados | ✅ Automatizado. ⚠️ Aparência real não verificada em aparelho |
| Exibição dos ícones | Teste de integração confirma os 5 ícones desenhados na barra de abas | ✅ |
| Diferentes dimensões de tela | Layout flexível; conferido pelo responsável no aparelho físico | ✅ Aparelho real (checklist do responsável) |
| Abertura dos bancos SQLite | Teste com a lógica real de abertura: cópia do banco empacotado, modo somente leitura, recópia ao mudar de versão, migrações do banco do usuário | ✅ Com SQLite do Node; ⚠️ expo-sqlite nativo não executado |
| Consulta a livros, capítulos e versículos | Testes do repositório real contra o banco gerado | ✅ |
| Busca textual offline | FTS5 com e sem acento ("graça" = "GRACA": mesmo número de versículos), várias palavras, entradas inválidas | ✅ |
| Persistência local | Gravar, fechar, reabrir o arquivo e ler de novo; isolamento entre identidades; migração v1 → v2 | ✅ |
| Tratamento de erros de inicialização | Teste de integração: falha ao abrir o banco mostra o erro amigável, e "Tentar novamente" recupera | ✅ |
| Testes automatizados | `npm test` | ✅ 100 testes em 16 suítes |
| `expo-doctor` | Executado sem acesso à API do Expo | ⚠️ 18 de 20 aprovadas; as 2 restantes dependem de rede — rodar no computador |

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
| 28/11/2026 | 1 — Fundação técnica (parte 1) | Git, protótipo preservado, projeto Expo SDK 58, tokens, componentes, 5 abas, banco bíblico | 60 testes em 9 suítes; `expo export` Android/iOS |
| 28/11/2026 | 1 — Correção após o 1º teste no aparelho | O app abria em `/entrar` no Expo Go e "Continuar sem conta" gerava `GO_BACK` sem destino (D-028) | Reproduzido em teste com `exp://IP:8081`; corrigido; 100 testes |
| 28/11/2026 | 1 — Fundação técnica (parte 2) | Componentes restantes, rotas secundárias, script bíblico com 18 verificações e relatório, isolamento por identidade, inventário, testes de integração | `npm run verify`: 97 testes em 16 suítes; Metro e `expo export` Android/iOS |
