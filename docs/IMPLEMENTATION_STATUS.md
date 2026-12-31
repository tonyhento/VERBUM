# VERBUM — Status de implementação

**Atualizado em:** 02/12/2026 · **Etapa atual:** 6 (Authentication & Cloud) — 6.1 concluída e validada no projeto `verbum-dev`; 6.2 implementada e testada automaticamente, aguardando o roteiro T-AUTH no aparelho (TESTING.md §14); **6.3 (Google no Android): login real validado em aparelho físico no build de desenvolvimento em 02/12/2026 (T-GOOGLE, passos essenciais); faltam o APK preview (bloco F) e os passos complementares (§17)**. E-mail na 6.4. v1.0 somente Android por APK (D-053). Etapa 5 concluída. Etapa 4: T-EXP não executado. Etapa 1 validada em aparelho físico.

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
| BottomSheet | Implementado na Etapa 2 | D-029; usado nas ações do versículo, aparência, seletor e editores |
| Áreas principais | Implementado | 5 abas até 30/11/2026; agora 3 abas (D-058), teste navega pelas 3 e pelos atalhos do Perfil |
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

### Etapa 2 — Bible Experience

Situação: **implementada**; testes automatizados e de ambiente simulado aprovados; **nenhum teste em aparelho físico ainda** (o roteiro T-BIB aguarda o responsável pelo produto).

Commits: `55d801f` 2.1 Bible Library · `2846852` 2.2 Scripture Reader · `566d0e3` 2.3 Verse Actions · `65e8f4e` 2.4 Bible Search · 2.5 QA (este documento).

| Evidência | Origem | Resultado |
| --- | --- | --- |
| 181 testes em 23 suítes, TypeScript (app + testes), lint | Automatizado (2 execuções completas seguidas) | ✅ |
| `expo export` Android e iOS (Hermes, 5,6 MB cada; banco bíblico de 7,6 MB empacotado) | Ambiente simulado | ✅ |
| `expo-doctor` sem acesso à API do Expo | Ambiente simulado | ⚠️ 18/20; as 2 restantes dependem de rede |
| SQLite: SQL, migração v3, FTS5, isolamento | Simulado (`node:sqlite`, D-027) | ✅ — ⚠️ expo-sqlite nativo não executado |
| Leitura, ações, busca, modo avião, fontes ampliadas, VoiceOver/TalkBack, Android e iOS | **Aparelho físico** | ⏳ Pendente (roteiro T-BIB) |

#### Critérios de aceite

| Critério | Status | Evidência |
| --- | --- | --- |
| Abrir os 66 livros; primeiro e último capítulo de cada | Implementado | `allChapters.test.ts`: 132 capítulos conferidos com o banco; percorre os 1.189 por "próximo" |
| Navegação entre capítulos e livros | Implementado | `reader.test.tsx` (Malaquias 4 ↔ Mateus 1; seletor livro → capítulo) |
| Texto não truncado | Implementado (automatizado) | Leitor renderiza o capítulo inteiro sem `numberOfLines`; ⏳ conferir no aparelho com fonte máxima |
| Busca por referência e por texto, com e sem acento | Implementado | `referenceQuery.test.ts` (16 formatos, Jó/João/Jonas), `search.test.tsx` (Jo 3:16, genesis 41:5, Salmos 23, Graça = Graca) |
| Seleção de versículos | Implementado | `selection.test.ts`, `verseActions.test.tsx` (trecho 16–17) |
| Grifo: criar, alterar e remover | Implementado | `verseActions.test.tsx`; remover não afeta favorito nem anotação |
| Favorito: adicionar e remover | Implementado | `verseActions.test.tsx`, `userBibleData.test.ts` |
| Anotação: criar, editar e excluir | Implementado | `verseActions.test.tsx` (com confirmação) e tela Anotações |
| Registro no Diário | Implementado | `verseActions.test.tsx`: referência, edição, texto citado, reflexão, identidade; consulta e "Abrir na Bíblia" |
| Compartilhamento nativo e cópia | Implementado (simulado) | `Share.share` e área de transferência simulados; ⏳ folha nativa no aparelho |
| Persistência após reinício; preferências de leitura restauradas | Implementado | `userBibleData.test.ts` (reabrir arquivo), `reader.test.tsx` (aparência e posição após remontar o app) |
| Isolamento por identidade | Implementado | `userBibleData.test.ts`: outra identidade não vê grifos, favoritos, anotações, Diário nem leitura |
| Modo avião | Implementado (por construção) | Nenhuma chamada de rede no app; ⏳ confirmar no aparelho |
| Fontes ampliadas | Parcial | Textos respeitam a fonte do sistema (versículo até 1,6×); ⏳ conferir no aparelho |
| Android e iOS | Parcial | Pacotes das duas plataformas gerados; ⏳ execução em aparelho |
| Sem regressão nas cinco abas | Implementado | `app.test.tsx` (5 abas); Diário agora lista registros da Bíblia e mantém a ovelha quando vazio |

| Item | Status | Observação |
| --- | --- | --- |
| 2.1 Biblioteca: busca, continuar leitura, marcações com contagens reais, AT/NT, livros | Implementado | |
| 2.2 Leitor: referência, seletor, aparência (D-036), números, texto do SQLite, anterior/próximo, posição, lidos | Implementado | Sem títulos inventados nem comentários no texto |
| 2.3 Ações do versículo, Favoritos, Grifos, Anotações, registro do Diário | Implementado | Diário completo (oração, texto livre, edição) é da Etapa 4 |
| 2.4 Busca | Implementado | Ordem canônica; sem ranqueamento (D-035) |
| Histórico: última leitura, capítulos visitados, posição aproximada, lidos, última atividade | Implementado | `chapter_visits` agregado; aberto ≠ concluído |
| Tema escuro | Parcial | Variantes de grifo propostas e testadas; não exposto (D-010) |
| Testes E2E (Maestro) | Pendente | Sem Maestro neste ambiente; o roteiro T-BIB cobre os fluxos |

#### Revisão da Etapa 2 antes da Etapa 3 (29/11/2026)

| Item | Situação real |
| --- | --- |
| Implementação 2.1–2.5 | Concluída; 184 testes em 24 suítes, TypeScript e lint aprovados (último commit `43e5d16`) |
| Teste em aparelho físico | Um relato do responsável (Android): linhas sobrepostas no leitor. Corrigido em `43e5d16`; **correção confirmada no aparelho pelo responsável (29/11/2026)** |
| Roteiro T-BIB (29 passos) | **Não executado** (informado pelo responsável em 29/11/2026). Não considerado aprovado |
| iOS | Nunca executado em aparelho |
| expo-sqlite nativo, folha de compartilhar, háptica, gestos, TalkBack/VoiceOver | Não verificados em aparelho |
| `expo-doctor` | 18/20 sem rede; as 2 restantes nunca rodaram com internet |
| Pendências que continuam | D-003 (fonte oficial), revisão humana da errata, D-019 (licença e créditos), D-010 (tema escuro), Maestro/E2E não configurado |

A Etapa 3 começa com essas pendências em aberto; nenhuma delas bloqueia o desenvolvimento local, mas os itens de aparelho devem ser executados antes de publicar.

### Etapa 3 — Home & Devotional

Situação: **implementada**; testes automatizados e de ambiente simulado aprovados; **nenhum teste em aparelho físico ainda** (roteiro T-DEV aguarda o responsável).

Commits: `1b42d78` 3.1 · `7b5293a` refatoração das ações do versículo · `ae6db6f` 3.2 · `b31bb6d` 3.3 · `a84a77b` 3.4 · `3461fdc` 3.5 · 3.6 QA (documentação).

| Evidência | Origem | Resultado |
| --- | --- | --- |
| 223 testes em 29 suítes, TypeScript (app + testes), lint | Automatizado (2 execuções completas seguidas) | ✅ |
| `expo export` Android e iOS (Hermes, 5,7 MB cada; 5 imagens e banco bíblico empacotados) | Ambiente simulado | ✅ |
| `expo-doctor` sem acesso à API do Expo | Ambiente simulado | ⚠️ 18/20; as 2 restantes dependem de rede |
| SQLite: migração v4, sessões, Diário idempotente, isolamento | Simulado (`node:sqlite`, D-027) | ✅ — ⚠️ expo-sqlite nativo não executado |
| Revisão visual, modo avião, fontes ampliadas, leitores de tela, telas pequena e grande, Android e iOS | **Aparelho físico** | ⏳ Pendente (roteiro T-DEV) |

#### Critérios de aceite

| Critério | Status | Evidência |
| --- | --- | --- |
| Carregamento da Home | Implementado | `home.test.tsx`, `app.test.tsx` |
| Saudação pelo horário local | Implementado | `week.test.ts` (5h, 11h, 12h, 17h, 18h, 0h, 4h; nome) |
| Calendário semanal, troca de mês e ano | Removido da Home (D-042) | Regras e componente mantidos e testados (`week.test.ts`: seg–dom, nov→dez, dez→jan, 29/02) |
| Seleção de dias anteriores | Removido da Home (D-042) | A rota `/devocional/[data]` continua aceitando dias anteriores e bloqueando futuros (`devotional.test.tsx`) |
| Troca do devocional diário e associação estável data → conteúdo | Implementado | `devotionalContent.test.ts` (ciclo, mês, ano, antes do início, 120 dias sem repetição) |
| Alternância de imagens | Implementado | Capa fixa por devocional, nunca igual em dias seguidos (teste) |
| Navegação pelas quatro etapas | Implementado | `devotional.test.tsx` |
| Saída e retomada | Implementado | `devotional.test.tsx` (sair na Reflexão → Home "Continuar" → reabrir na Reflexão) |
| Conclusão persistente, sem duplicação | Implementado | `devotionalData.test.ts` (reabrir arquivo), `devotional.test.tsx` (revisita) |
| Integração com o leitor bíblico | Implementado | Favorito feito na Leitura aparece no leitor; "Abrir capítulo completo" e retorno à etapa |
| Reflexões no Diário; oração pessoal | Implementado | `devotional.test.tsx` (salvar, atualizar sem duplicar, oração, origem no Diário) |
| Atualização da Home após conclusão | Implementado | `devotional.test.tsx` (cartão "Rever devocional", calendário "concluído") |
| Continuação da leitura bíblica | Implementado | `home.test.tsx` (posição real; sem histórico: orientação, sem referência fictícia) |
| Isolamento por identidade | Implementado | `devotionalData.test.ts` |
| Modo avião | Implementado (por construção) | Nenhuma chamada de rede; ⏳ confirmar no aparelho |
| Sem regressão na Etapa 2 | Implementado | Testes do leitor, ações e busca aprovados após a refatoração `useVerseActions` |
| Acessibilidade; dimensões de tela | Parcial | Rótulos (dias, etapas, progresso), alvos ≥ 44 pt, reduzir movimento; ⏳ conferir no aparelho |

| Item | Status | Observação |
| --- | --- | --- |
| 30 devocionais versionados (D-038) | Implementado | Texto do protótipo intacto; procedência e hash registrados |
| Introdução, tema, pergunta, oração, duração, referências complementares | Pendente (editorial) | `null` com status de revisão; nada inventado |
| Trecho da Leitura | Provisório | Versículo central ± 2, sinalizado na tela (D-039) |
| Oração (D-020) | Parcial | Estrutura pronta; convite à oração pessoal e registro opcional; orações não escritas |
| Jornada ativa na Home | Pendente (Etapa 4) | Estado vazio funcional que leva a Explorar |
| Onboarding (boas-vindas, nome) e "Palavra do dia" | Pendente | Previstos no roadmap antigo, não pedidos no briefing da Etapa 3 |
| Indicadores da Caminhada | Implementado | Etapa 5 |

#### Etapa 3.7 — Refinamento visual da Home (29/11/2026)

| Item | Status | Evidência |
| --- | --- | --- |
| Fidelidade ao protótipo (Home, cartão, calendário, seções, barra de abas, capa da Palavra) | Implementado — **aprovação visual pendente** | Capturas no Chrome a 360/390/414 dp (DESIGN_SYSTEM.md §11); 223 testes, TypeScript e lint aprovados |
| Validação visual em aparelho Android real | ⏳ Pendente | Só o responsável pelo produto pode aprovar |
| Regras de negócio, persistência, Bíblia, Diário | Sem alteração | Testes de dados e de integração inalterados e aprovados |

#### Pendências que continuam bloqueando a publicação (29/11/2026)

| Pendência | Referência | Bloqueia |
| --- | --- | --- |
| Licença da Bíblia Livre (CC BY 3.0 BR × 4.0) e texto de créditos | D-019 | Publicação |
| Comparação integral com a fonte oficial e revisão humana da errata (414 correções) | D-003, D-018 | Publicação |
| Procedência e licença das 5 imagens | ASSET_INVENTORY.md §1 | Publicação (não os testes locais) |
| Logotipo e ícones definitivos | ASSET_INVENTORY.md §2 | Publicação |
| Tema escuro | D-010 | Exposição do tema escuro |
| Orações dos 30 devocionais e revisão editorial (introduções, perguntas, trechos) | D-020, D-038, D-039 | Conteúdo definitivo do devocional |
| Validação em aparelho: T-BIB (Etapa 2) e T-DEV (Etapa 3) | TESTING.md §9–10 | Considerar as etapas aprovadas em aparelho |

### Etapa 4 — Explore & Journeys

Situação: **implementada**; testes automatizados e de ambiente simulado aprovados; **nenhum teste em aparelho físico ainda** (roteiro T-EXP).

Commits: `2756174` 4.1 · `7af3c60` fila de transações · `68e022f` 4.2 · `2dc2b98` 4.3–4.4 · `b392bbf` 4.5 · `278c0e4` 4.6 · `c73c133` 4.7 · 4.8 QA (documentação).

**Inventário do conteúdo:** 3 jornadas (Primeiros passos na fé — 3 etapas; Descanso para a alma — 2; Conhecendo Jesus — 7), 2 estudos (A luz em João — 1 lição; Como ler a Bíblia — 3 lições, com explicações), plano Bíblia em um ano (365 dias, 1.189 capítulos validados) e 30 devocionais. Todas as etapas têm passagem conferida no banco e pergunta de reflexão; nenhuma tem objetivo, introdução, oração ou duração (pendências editoriais).

| Evidência | Origem | Resultado |
| --- | --- | --- |
| 247 testes em 32 suítes, TypeScript (app + testes), lint | Automatizado (2 execuções completas) | ✅ |
| `expo export` Android e iOS (Hermes, 5,8 MB cada) | Ambiente simulado | ✅ |
| Capturas de Explorar a 360/390/414 dp comparadas ao protótipo | Chrome (cópia com react-native-web e banco simulado) | ✅ revisão visual — ⚠️ aprovação visual pendente |
| SQLite: migração v5, participação, etapas, salvos, histórico, isolamento | Simulado (`node:sqlite`, D-027) | ✅ — ⚠️ expo-sqlite nativo não executado |
| Modo avião, fontes ampliadas, leitores de tela, Android e iOS | **Aparelho físico** | ⏳ Pendente (roteiro T-EXP) |

#### Critérios de aceite

| Critério | Status | Evidência |
| --- | --- | --- |
| Carregamento de Explorar; quatro categorias | Implementado | `explore.test.tsx` |
| Busca local | Removida da tela Explorar (D-059) | Continua a busca dentro da categoria Devocionais; `searchCatalog` coberto por `exploreCatalog.test.ts` |
| Abertura dos conteúdos; início e retomada de jornadas | Implementado | `explore.test.tsx`, `contentData.test.ts` |
| Conclusão de etapas; progresso persistente; sem duplicações | Implementado | `contentData.test.ts` (reabrir arquivo, idempotência) |
| Pausa e retomada; encerramento com confirmação | Implementado | `explore.test.tsx`, `contentData.test.ts` |
| Estudos bíblicos (explicação separada do texto bíblico) | Implementado | `explore.test.tsx` |
| Planos de leitura; validação das referências do plano | Implementado | `exploreCatalog.test.ts` (365 dias, 1.189 capítulos únicos), `explore.test.tsx` |
| Conteúdos salvos | Implementado | `contentData.test.ts`, `explore.test.tsx` |
| Catálogo de devocionais sem marcar o diário | Implementado | `contentData.test.ts`, `explore.test.tsx` |
| Integração com a Bíblia e com o Diário | Implementado | Passagem do SQLite com ações do leitor; reflexão no Diário com origem |
| Jornada na Home | Implementado | `explore.test.tsx` (etapa atual e progresso reais; sem jornada, convite) |
| Isolamento por identidade | Implementado | `contentData.test.ts` |
| Modo avião | Implementado (por construção) | Sem rede; ⏳ confirmar no aparelho |
| Tamanhos de tela; fidelidade visual | Parcial | Capturas 360/390/414 dp; ⏳ aprovação no aparelho |
| Sem regressões | Implementado | Todas as suítes das Etapas 1–3 aprovadas |

| Item | Status | Observação |
| --- | --- | --- |
| Várias participações ativas, uma jornada principal (D-044) | Implementado | |
| Contratos para a Caminhada | Implementado | ARCHITECTURE.md §13 |
| Objetivo, introdução, oração, duração de jornadas e estudos | Pendente (editorial) | `null`; nada inventado |
| Capas de jornadas e estudos | Provisório | Reutilizam as 4 imagens aprovadas (procedência pendente) |
| E2E (Maestro) | Pendente | Não disponível no ambiente |

### Etapa 5 — Journal & Progress

Situação: **implementada**; testes automatizados e de ambiente simulado aprovados; **nenhum teste em aparelho físico** (roteiro T-JRN). Revisão da Etapa 4 antes de começar: implementada, 247 testes aprovados, T-EXP não executado (docs/reports/etapa-5-auditoria-dados.md).

Commits: `c4cbabd` 5.1 · `466acd6` 5.2–5.3 · `bb3f9b1` 5.4–5.5 · `484625a` 5.6 · `249cfaf` 5.7 · 5.8 QA (ajustes visuais e documentação).

| Evidência | Origem | Resultado |
| --- | --- | --- |
| 278 testes em 36 suítes, TypeScript (app + testes), lint | Automatizado (2 execuções completas) | ✅ |
| `expo export` Android e iOS (Hermes, 5,9 MB cada) | Ambiente simulado | ✅ |
| `expo-doctor` | Sem rede | 18/20 (as 2 falhas exigem a API da Expo) |
| Capturas do Diário, editor, registro e Caminhada a 360 e 390 dp | Chrome (cópia com react-native-web e banco simulado) | ✅ revisão visual (docs/visual/etapa-5-*.png) — ⚠️ aprovação visual pendente |
| SQLite: migração v6 com backfill, registros, busca, rascunhos, progresso, isolamento | Simulado (`node:sqlite`, D-027) | ✅ — ⚠️ expo-sqlite nativo não executado |
| Teclado, modo avião, fontes ampliadas, leitores de tela, Android e iOS | **Aparelho físico** | ⏳ Pendente (roteiro T-JRN) |

#### Critérios de aceite

| Critério | Status | Evidência |
| --- | --- | --- |
| Criação, edição e exclusão de registros | Implementado | `journalData.test.ts`, `journal.test.tsx` |
| Recuperação de rascunhos | Implementado | `journal.test.tsx` (grava sozinho, pergunta ao sair, recupera, descarta com confirmação); persistência após reabrir em `journalData.test.ts` |
| Categorias e filtros | Implementado | 5 categorias (D-048); filtros e estados vazios por categoria |
| Busca (título, texto, categoria, referência, conteúdo de origem) | Implementado | `journalData.test.ts` (6 casos + sem resultado + caracteres especiais) |
| Registros da Bíblia, dos devocionais e das jornadas | Implementado | `journal.test.tsx`, `verseActions.test.tsx`, `explore.test.tsx` |
| Abertura de referências bíblicas | Implementado | "Abrir … na Bíblia" leva ao leitor no versículo |
| Persistência após reiniciar | Implementado (simulado) | Reabrir o arquivo SQLite nos testes de dados |
| Isolamento por identidade | Implementado | `journalData.test.ts`, `progressData.test.ts` |
| Calendário mensal; mudança de mês e ano | Implementado | `walk.test.tsx`, `progressData.test.ts` (grade, ano bissexto, dezembro) |
| Resumo semanal; ausência de contagens duplicadas | Implementado | `progressData.test.ts` (devocional diário + catálogo = 1; edição não conta; desmarcar não conta) |
| Progresso bíblico; capítulos únicos | Implementado | `progressData.test.ts` (1.189 / 929 / 260; limite de 100%) |
| Jornadas ativas e concluídas; estudos e planos | Implementado | Seção "Seus conteúdos" (ativos, pausados, concluídos); `walk.test.tsx` |
| Histórico espiritual | Implementado | Paginado, sem texto pessoal (`progressData.test.ts`, `walk.test.tsx`) |
| Atualização imediata das interfaces | Implementado | Recarrega no foco e a cada alteração (`userDataStore`) |
| Modo avião | Implementado (por construção) | Nenhuma chamada de rede; ⏳ confirmar no aparelho |
| Diferentes dimensões de tela | Parcial | Capturas a 360 e 390 dp; ⏳ aparelho |
| Acessibilidade | Parcial | Rótulos, estados selecionados, cabeçalhos; ⏳ TalkBack/VoiceOver |
| Fidelidade visual ao protótipo | Parcial | Diário segue o protótipo (título, cartões, ovelha, botão +); a Caminhada não existe no protótipo e reutiliza os componentes da Home; ⏳ aprovação |
| Sem regressões | Implementado | Todas as suítes das Etapas 1–4 aprovadas (3 testes ajustados à nova lista do Diário e à nova descrição da Caminhada) |

| Item | Status | Observação |
| --- | --- | --- |
| Gratidão | Implementado como categoria | D-048 |
| Sequência de dias, tempo dedicado | Fora (decisão) | D-051: sem indicador anterior nem medição confiável |
| Data do registro editável | Pendente | `entry_date` = data local de criação (D-049) |
| Criptografia do banco local | Não implementada | Ver ARCHITECTURE.md §14 (medidas antes da publicação) |
| Sincronização | Contratos documentados | ARCHITECTURE.md §14; implementação na Etapa 6 |

### Etapa 6 — Authentication & Cloud

Escopo de plataforma alterado pelo responsável (D-053): v1.0 só Android, por APK; login com Apple removido (D-005 atualizada).

#### 6.1 — Cloud Foundation (30/11/2026)

Situação: **concluída** — testada localmente e validada no projeto real `verbum-dev`. Projeto `verbum-dev` (plano Free) criado pelo responsável em 30/11/2026, e o app ligado a ele por `app/.env` (fora do Git). Em 30/11/2026, no PC do responsável (o ambiente do Claude não alcança `*.supabase.co`), foram feitos três passos. Saída registrada pelo responsável:

- migrações aplicadas com o CLI 3.4.0;
- Security Advisor rodado;
- RLS testada no projeto.

| Evidência | Origem | Resultado |
| --- | --- | --- |
| Auditoria das 17 tabelas locais (12 sincronizam, 5 ficam no aparelho) | docs/reports/etapa-6-auditoria-entidades.md; `remoteSchema.test.ts` | ✅ |
| Migrações SQL aplicadas em PostgreSQL 16.15 real | `supabase/rls-tests/run-local-postgres.sh` | ✅ |
| RLS com duas contas, anon e sessão sem identidade: 175 verificações de SELECT, INSERT, UPDATE e DELETE, incluindo acesso indevido, troca de dono, upsert com id alheio, revisão velha, cascata da exclusão | Postgres 16 + imitação do `auth`; **repetido no projeto real** (linha abaixo) | ✅ |
| Teste de sabotagem (política aberta inserida de propósito é detectada) | Postgres real | ✅ |
| Migrações reconhecidas pelo Supabase CLI 3.4.0 (`migration list`) | CLI contra Postgres local | ✅ (aplicação pelo CLI não executada: pede confirmação para escrever) |
| Configuração do cliente, recusa de secret/service_role, classificação de falhas, tipos = migrações, nenhuma credencial no app | 27 testes novos (`cloudConfig`, `remoteSchema`, `noSecrets`) | ✅ — 305 testes em 39 suítes |
| Projeto Supabase `verbum-dev` criado, URL e publishable key no `app/.env` | Responsável pelo produto | ✅ |
| Migrações aplicadas (`db push --remote`); `migration list --remote` mostra 20261130160000 e 20261130160100 em Local e Remote | PC do responsável, projeto `verbum-dev` | ✅ |
| Security Advisor (`db advisors --remote --type security --level warn`): "No issues found" | Projeto `verbum-dev` | ✅ |
| 175 verificações de RLS no projeto real (`db query --remote`): "RLS: todas as verificações passaram" | Projeto `verbum-dev` (Postgres e `auth` do Supabase) | ✅ |
| Conexão pelo app (`npm run check:cloud`): `.env` lido, serviço respondendo, chave aceita, e-mail ligado, Google desligado (6.3), 13 tabelas existentes e fechadas para visitantes, "tudo certo" | PC do responsável, 30/11/2026 | ✅ (a 1ª tentativa falhou: o verificador usava o leitor de `.env` do Node, que não tolera o BOM do PowerShell 5.1; corrigido para usar o leitor do Expo) |
| Migrações conferidas contra a skill oficial `supabase/agent-skills` (RLS em todas as tabelas, GRANTs explícitos, UPDATE com USING + WITH CHECK e política de SELECT, ownership com `(select auth.uid())`, SECURITY DEFINER só em esquema não exposto e sem EXECUTE público) | Revisão | ✅ |

Dependência adicionada: `@supabase/supabase-js` 2.120.0 (JavaScript puro, sem código nativo). Polyfill de URL não é necessário no Expo atual. Ainda não é importada por nenhuma tela: o cliente só passa a ser usado na 6.2.

#### 6.2 — Authentication Experience (30/11/2026)

Situação: **implementada**; testes automatizados aprovados; **nenhum login real ainda**, porque Google (6.3) e e-mail (6.4) dependem de configuração externa. A troca de identidade foi testada com um cliente de autenticação simulado e SQLite real.

| Evidência | Origem | Resultado |
| --- | --- | --- |
| Sessão: restaurar, renovar só em primeiro plano, offline ≠ sessão recusada, sessão encerrada pelo servidor preserva dados, sair (com e sem internet) volta ao visitante, troca de conta sem misturar dados | `tests/data/session.test.ts` (8 testes, SQLite real + cliente simulado) | ✅ |
| Sessão no armazenamento seguro em pedaços ≤ 2048 bytes; pedaço perdido descarta a sessão | `tests/unit/secureStorage.test.ts` (5) | ✅ |
| Telas: visitante, entrar com Google/e-mail "em breve" (nunca simulados), sem Apple, conta conectada com saída confirmada, sessão encerrada | `tests/integration/account.test.tsx` (4) + `app.test.tsx` | ✅ — 322 testes em 42 suítes |
| Pacote Android com Supabase e armazenamento seguro | `expo export -p android` (Hermes, 6,6 MB); só a URL e a publishable key embutidas; nenhuma `service_role` | ✅ |
| Capturas da entrada (360 e 390 dp) e do Perfil comparadas à boas-vindas do protótipo (fundo linho, marca em contorno, título serifado, pílulas) | Chrome (cópia com react-native-web) — `docs/visual/etapa-6-2-entrar.png` | ✅ revisão visual — ⚠️ aprovação pendente |
| Tela de entrada e Perfil no aparelho (Expo Go) | **Aparelho físico** | ⏳ Pendente (T-AUTH) |
| Login real, restauração após reabrir com conta real, expiração real | Depende de 6.3/6.4 | ⏳ Pendente |

Dependência adicionada: `expo-secure-store` ~58.0.3 (D-057), com o plugin `configureAndroidBackup` no `app.json`.

#### 6.3 — Google Authentication (01–02/12/2026)

Situação: **Implementado no build de desenvolvimento**, com login real validado em aparelho físico em 02/12/2026 (T-GOOGLE, passos essenciais). **Ainda pendentes:** o APK `preview` (bloco F, inclusive reabrir sem internet), a segunda conta Google (passos 11–12), o toque duplo, as permissões, o TalkBack e a regressão sem internet (passos 16–18). O identificador `io.github.tonyhento.verbum` foi aprovado pelo responsável (D-063).

| Evidência | Origem | Resultado |
| --- | --- | --- |
| Fluxo Google → ID token → `signInWithIdToken` → identidade ativa; cancelar; toque duplo; sem Play Services; sem internet (Google e Supabase); DEVELOPER_ERROR; token ausente ou recusado; serviço fora do ar; conta do Google esquecida após falha; token nunca em log | `tests/unit/googleSignIn.test.ts` (17, seleção nativa e Supabase simulados) | ✅ |
| Visitante → conta Google sem tocar nem enviar os dados do visitante; restaurar ao reabrir; sair esquece a conta do Google | `tests/data/session.test.ts` (+4, SQLite real) | ✅ |
| Tela: Expo Go "Na versão instalada"; configurado entra e volta ao Perfil com nome, e-mail e "Conta Google"; cancelar sem erro; 5 mensagens de falha com visitante intacto; botão travado enquanto entra | `tests/integration/account.test.tsx` (+9) | ✅ |
| Sem segredo nem Client ID fixo no app; só escopos básicos, sem acesso offline | `tests/unit/noSecrets.test.ts` (+3) | ✅ |
| TypeScript, lint e testes | `npm run verify` | ✅ 368 testes em 44 suítes |
| Pacote Android com o Client ID embutido pelo ambiente, sem segredos | `expo export -p android` com valores fictícios (Hermes, 6,7 MB) | ✅ |
| Projeto nativo gerado com o pacote `io.github.tonyhento.verbum`, sem Google Services/Firebase e sem permissão nova | `expo prebuild -p android` numa cópia (não versionada) | ✅ |
| `eas.json` (development e preview, APK) válido | `@expo/eas-json` do eas-cli 27.11.0 | ✅ |
| Compilação do APK de desenvolvimento (Gradle) | EAS Build, perfil `development` | ✅ instalado no aparelho do responsável (01/12/2026) |
| Google Cloud: projeto `VERBUM`, consentimento (Externo, em teste), cliente Web e dois clientes Android (um por keystore do EAS — ver SUPABASE_SETUP §3.3); provider Google ligado no Supabase com os três Client IDs | Responsável pelo produto, 02/12/2026 | ✅ |
| Login real com conta Google; isolamento (visitante não aparece na conta nem é enviado); restaurar ao reabrir; sair volta ao visitante com os dados dele e pede a conta de novo; cancelar sem erro; sem internet mostra "Sem conexão…" e mantém o visitante; app aberto continua funcionando em modo avião; usuário com provider `google` no painel | **Aparelho físico**, build `development` (T-GOOGLE passos 1–10 e 13; reabrir sem internet adiado para o preview), 02/12/2026 | ✅ |
| Segunda conta (11–12), toque duplo, permissões, TalkBack, regressão sem internet (16–18) | Aparelho físico | ⏳ Pendente |
| APK `preview` sem o PC, inclusive reabrir sem internet (bloco F) | Aparelho físico | ⏳ Pendente |

Dependências adicionadas (via `npx expo install`, justificadas em D-062 e D-064):

- `@react-native-google-signin/google-signin` 17.0.0;
- `expo-dev-client` ~58.0.22.

Novos arquivos e ajustes:

- `app/eas.json` e o script `npm run start:dev`;
- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` no `.env.example`;
- o `npm run check:cloud` agora confere o Client ID e se o provider Google está ligado.

#### Navegação em 3 abas (D-058, 30/11/2026)

A pedido do responsável, a navegação passou de 5 para 3 abas: Início, Bíblia e Perfil. Diário, Caminhada e Explorar são abertos pelo Perfil. A proposta foi mostrada em imagem e aprovada antes do código.

| Evidência | Origem | Resultado |
| --- | --- | --- |
| 3 abas com rótulo, ícone e seleção; navegação entre elas; sem avatar no cabeçalho | `app.test.tsx` | ✅ |
| Perfil abre Diário, Caminhada e Explorar como telas próprias, sem barra de abas, e volta ao Perfil; guardados e conta no Perfil | `app.test.tsx` | ✅ |
| Fluxos existentes (devocional → Diário, Explorar, Caminhada, conta) | todas as suítes; `devotional.test.tsx` abre o Diário pelo Perfil | ✅ — 323 testes em 42 suítes |
| Captura do Perfil e do Diário (botão + sem barra de abas) | Chrome (react-native-web) — `docs/visual/navegacao-3-abas.png` | ✅ revisão visual |
| No aparelho | **Aparelho físico** | ⏳ Pendente (T-NAV, TESTING.md §15) |

#### Ovelha animada (D-060, 30/11/2026)

A pedido do responsável, a ovelha dos estados vazios virou um componente vetorial animado (`Mascot`) com 7 poses aprovadas no canvas de design. Três poses estão em uso: Diário, busca e guardados. As outras quatro ficam prontas para quando os estados correspondentes existirem. Nenhuma dependência nova.

| Evidência | Origem | Resultado |
| --- | --- | --- |
| 7 poses com camadas existentes e quadros-chave coerentes; cada pose renderiza e inicia uma animação por camada com movimento; pulinho ao toque; "Reduzir movimento" deixa a ovelha parada e sem pulo; ovelha fora da árvore de acessibilidade; `EmptyState` com `mascot` | `tests/components/mascot.test.tsx` (13 testes) | ✅ |
| Diário vazio mostra a pose `diario`; busca sem resultado mostra a pose `busca` | `journal.test.tsx`, `search.test.tsx` | ✅ |
| Typecheck, lint e suíte completa | `npm run verify` | ✅ 335 testes em 43 suítes |
| Pacote Android compila com o componente | `expo export -p android` (Hermes, 6,6 MB) | ✅ |
| As 7 poses dentro do círculo de 160 pt, animando quadro a quadro, e o pulinho ao toque | Chrome (cópia com react-native-web, animação em JS) | ✅ revisão visual. A pose `offline` foi reenquadrada porque os cantos do círculo cortavam a nuvem |
| Animação nativa no aparelho, desempenho na rolagem, "Remover animações" do Android, TalkBack | **Aparelho físico** | ⏳ Pendente (T-MASC, TESTING.md §16) |

#### Diário sem categorias e sem busca (D-061, 30/11/2026)

A pedido do responsável, o Diário deixou de pedir e de mostrar categoria, e perdeu os filtros e a busca. A coluna `category` foi preservada no banco local e no remoto, sem migração.

| Evidência | Origem | Resultado |
| --- | --- | --- |
| Editor sem categoria; registro novo salvo como `free`; editar um registro da Bíblia mantém `verse` | `journal.test.tsx` | ✅ |
| Lista agrupada por período, sem busca, filtros nem nome de categoria; registro antigo com categoria continua listado | `journal.test.tsx` | ✅ |
| Caminhada: "Registro no Diário" no histórico | `walk.test.tsx`, `progressData.test.ts` | ✅ |
| Cartões vindos da Bíblia e do Explorar continuam abrindo o registro | `verseActions.test.tsx`, `explore.test.tsx` | ✅ |
| Typecheck, lint e suíte completa | `npm run verify` | ✅ 335 testes em 43 suítes |
| Cartões do Diário | Chrome (react-native-web, cartões com registros de exemplo) | ✅ revisão visual |
| No aparelho | **Aparelho físico** | ⏳ Pendente (T-JRN, blocos B a D, atualizados) |

#### Lumi, Perfil e Conheça a Lumi (D-065, 11/12/2026)
| Item | Status | Evidência |
| --- | --- | --- |
| Estados vazios de Diário, Favoritos, Anotações e Grifos com as artes da Lumi (`EmptyState art`) | Implementado | `tests/integration/journal.test.tsx`; conferir no aparelho |
| Diário com título no cabeçalho e convite "Toque aqui para escrever" com seta para o + | Implementado | `tests/integration/journal.test.tsx`; posição da seta a conferir no aparelho |
| Perfil com `TopBar`, lista padronizada, "Suas marcações" e seção "Sobre" | Implementado | `tests/integration/app.test.tsx` |
| Tela Conheça a Lumi (`/lumi`) e ação "Ler Salmos 119:105" (abre no versículo 105) | Implementado | `tests/integration/app.test.tsx` |
| Bíblia sem o bloco "Suas marcações" | Implementado | `tests/integration/app.test.tsx` |
| Salmo 119 sem a letra hebraica no início das estrofes (D-066) | Implementado | `tests/unit/verseText.test.ts` |
| Leitor abre versículo distante sem piscar | Implementado | Conferir no aparelho |
| Arte própria da Lumi para a tela Conheça a Lumi | Pendente | Adiada pelo responsável em 11/12/2026 |
| Conferência visual em tema escuro e com fonte ampliada | Pendente | Precisa do aparelho |

#### Configurações e tema escuro (D-010, D-067, 12/12/2026)
| Item | Status | Evidência |
| --- | --- | --- |
| Tela de Configurações com Aparência, Leitura, Notificações, Conta e Sobre | Implementado | `tests/integration/settings.test.tsx` |
| Tema Claro / Escuro / Automático, imediato e salvo no aparelho | Implementado | `tests/integration/settings.test.tsx`, `tests/unit/preferencesStore.test.ts` |
| Paleta escura com contraste AA | Implementado | `tests/unit/theme.test.ts` |
| Fundo nativo, barra de status e tema da navegação acompanham o tema | Implementado | Conferir no aparelho |
| Lembretes locais de leitura e devocional (liga/desliga e horário) | Implementado | `tests/unit/reminders.test.ts`, `tests/integration/settings.test.tsx`; entrega real só no aparelho |
| Tocar no lembrete abre uma tela específica | Pendente | Hoje abre o app no Início |
| Política de privacidade e termos (PER-08) | Pendente | Sem endereço publicado |
| Revisão visual de todas as telas no tema escuro | Pendente | Precisa do aparelho |

### Etapas seguintes

| Área | Status | Observação |
| --- | --- | --- |
| Bíblia (leitura, busca, ações do versículo) | Implementado | Etapa 2; aguarda T-BIB no aparelho |
| Início / Devocional | Implementado | Etapa 3; aguarda T-DEV; orações dependem de D-020 |
| Onboarding | Pendente | Não incluído no briefing da Etapa 3 |
| Diário completo | Implementado | Etapa 5; aguarda T-JRN |
| Explorar / Jornadas / Planos | Implementado | Etapa 4; aguarda T-EXP |
| Caminhada | Implementado | Etapa 5; aguarda T-JRN |
| Perfil completo / tema escuro | Pendente | Etapa 6; tema escuro depende de D-010 |
| Login (Google, e-mail com código) | Parcial | 6.2: tela, sessão e visitante prontos. 6.3: Google implementado e validado com conta real no build de desenvolvimento (02/12/2026); falta o APK preview. E-mail na 6.4. Apple fora da v1.0 (D-053) |
| Sincronização | Parcial | 6.1: banco remoto, RLS e cliente prontos; migrações aplicadas e RLS validada no projeto `verbum-dev` (30/11/2026); motor na 6.6 |
| Exclusão de conta | Pendente | Etapa 6.7 (Edge Function no `verbum-dev`) |
| Créditos da Bíblia | Bloqueado | D-019 (licença a confirmar) |
| Publicação nas lojas | Adiada (D-075) | App web instalável pelo navegador; sem APK e sem lojas |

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
| 28/11/2026 | 1 — Validação no aparelho | Checklist de 19 itens aprovado pelo responsável pelo produto no Expo Go | Aparelho físico (responsável) |
| 28/11/2026 | 2 — Bible Experience (2.1–2.5) | Biblioteca, leitor, ações do versículo, Favoritos/Grifos/Anotações, registro no Diário, busca por referência e texto, banco do usuário v3 | `npm run verify`: 181 testes em 23 suítes (2 execuções); `expo export` Android/iOS; ⏳ T-BIB no aparelho |
| 29/11/2026 | 2 — Correção após o 1º teste no aparelho | No Android, as linhas dos versículos se sobrepunham no leitor: o número do versículo (Text aninhado) tinha entrelinha 12, e o Android aplica a entrelinha do trecho aninhado ao parágrafo inteiro | Aparelho físico (responsável); corrigido; teste de regressão `tests/components/verseItem.test.tsx` |
| 29/11/2026 | 3 — Home & Devotional (3.1–3.6) | Conteúdo versionado dos 30 devocionais, Home com calendário e saudação, fluxo em 4 etapas, integração com Bíblia e Diário, retomada e conclusão, banco do usuário v4 | `npm run verify`: 223 testes em 29 suítes (2 execuções); `expo export` Android/iOS; ⏳ T-DEV no aparelho |
| 29/11/2026 | 3.7 — Ajuste pedido pelo responsável | Home sem data e sem calendário semanal (D-042) | 222 testes; ⏳ aprovação visual no aparelho |
| 29/11/2026 | 3.7 — Refinamento visual | Capa fora do texto, cartão mais baixo, calendário compacto, etapas em régua, títulos serifados, seções independentes, barra de abas mais leve | Capturas comparativas no Chrome; 223 testes; ⏳ aprovação visual no aparelho |
| 29/11/2026 | 3 — Aprovação | Etapa 3 e refinamento visual da Home aprovados pelo responsável pelo produto | Aprovação do responsável (aparelho); roteiro T-DEV não registrado passo a passo |
| 29/11/2026 | 4 — Explore & Journeys (4.1–4.8) | Catálogo versionado, Explorar, jornadas, estudos, plano anual, catálogo de devocionais, busca, salvos, Home e Diário integrados, banco v5 | `npm run verify`: 247 testes em 32 suítes (2 execuções); `expo export` Android/iOS; capturas; ⏳ T-EXP no aparelho |
| 29/11/2026 | 5 — Journal & Progress (5.1–5.8) | Diário completo (categorias, editor, rascunhos, busca, filtros, origem), Caminhada (jornada principal, semana, calendário, Bíblia por livro, conteúdos, histórico), banco v6, auditoria de privacidade e contratos de sincronização | `npm run verify`: 278 testes em 36 suítes (2 execuções); `expo export` Android/iOS; capturas; ⏳ T-JRN no aparelho |
| 30/11/2026 | 6.1 — Cloud Foundation | Escopo Android/APK (D-053, D-005); auditoria das entidades; migrações Postgres com RLS, versão do servidor e tombstones (D-054, D-055); cliente Supabase por variáveis de ambiente; tipos remotos; guia de configuração | `npm run verify`: 305 testes em 39 suítes; 175 verificações de RLS em Postgres 16; ⏳ projeto Supabase real |
| 30/11/2026 | 6.2 — Authentication Experience | Tela de entrada (Google/e-mail em breve, sem Apple), sessão no armazenamento seguro, restauração e renovação, visitante × conta sem misturar dados, sessão encerrada × sem internet, sair com confirmação (D-056, D-057) | `npm run verify`: 322 testes em 42 suítes; `expo export` Android; ⏳ T-AUTH no aparelho |
| 30/11/2026 | Navegação em 3 abas (D-058) | Início, Bíblia e Perfil; Diário, Caminhada e Explorar como telas próprias abertas pelo Perfil; guardados e conta no Perfil; avatar removido do cabeçalho | `npm run verify`: 323 testes em 42 suítes; captura no Chrome; ⏳ T-NAV no aparelho |
| 30/11/2026 | Explorar simplificado (D-059) | Só salvos, 4 categorias e destaque; busca e seções de lista removidas; botão sem corte de texto no Android | `npm run verify`: 322 testes em 42 suítes; captura no Chrome; ⏳ conferir o botão no aparelho |
| 30/11/2026 | Ovelha animada (D-060) | Componente `Mascot` (7 poses vetoriais, ciclo leve, pulinho ao toque, respeita "Reduzir movimento"); em uso no Diário vazio, na busca sem resultado e nos guardados vazios; `npm run build:mascot` | `npm run verify`: 335 testes em 43 suítes; `expo export` Android; captura no Chrome; ⏳ T-MASC no aparelho |
| 30/11/2026 | Diário sem categorias e sem busca (D-061) | Editor sem escolha de categoria; lista sem filtros nem busca; cartão, registro e histórico da Caminhada sem nome de categoria; coluna `category` preservada | `npm run verify`: 335 testes em 43 suítes; captura no Chrome; ⏳ T-JRN no aparelho |
| 01/12/2026 | Registro no Git | Ovelha (D-060) e Diário sem categorias (D-061) estavam fora do Git: registrados em commit próprio; linhas desatualizadas da 6.1 corrigidas | `git status` limpo, exceto `proposta-navegacao-3-abas.png` na raiz (sobra solta, não versionada) |
| 01/12/2026 | 6.3 — Google Authentication (preparação) | Seleção nativa + `signInWithIdToken`, reaproveitando a sessão da 6.2 (D-062); pacote `io.github.tonyhento.verbum` aprovado (D-063); EAS development/preview APK (D-064); guia Google Cloud + Supabase; roteiro T-GOOGLE | `npm run verify`: 368 testes em 44 suítes; `expo export` Android; ⏳ configuração externa e T-GOOGLE |
| 02/12/2026 | 6.3 — Google: configuração externa e teste real | Google Cloud (consentimento, cliente Web, dois clientes Android), provider Google no Supabase, Client ID Web no `.env`; login real no aparelho | T-GOOGLE (passos essenciais) no build `development`: ✅; ⏳ APK preview e passos complementares |
| 30/12/2026 | Versão web e site (D-072) | Site na raiz, app em `/app`, login Google por redirecionamento, instalação pela tela inicial, uso sem internet | `npm run verify`; Chrome com nginx local: abrir, gravar no Diário, ler, reabrir sem internet, ida ao login; ⏳ login real na web, iPhone e publicação no servidor |
| 30/12/2026 | Layout de computador e carrossel (D-073) | Menu lateral, duas colunas, livros em grade; carrossel dos horários no site pelo celular | `npm run verify`; capturas no Chrome a 1280 e 412 px; ⏳ conferir em aparelho físico |
| 31/12/2026 | Pinturas próprias (D-074) | 11 capas novas nos devocionais, jornadas, estudos e plano; site com a mesma série | `npm run verify`: 398 testes; capturas no Chrome; ⏳ conferir no aparelho com APK novo |
| 31/12/2026 | Instalação pelo navegador, sem APK (D-075) | Site e app sem referências ao APK; passos de instalação para Android e iPhone | `npm run verify`; Chrome com nginx local; ⏳ Android e iPhone físicos |
