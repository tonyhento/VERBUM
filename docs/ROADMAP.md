# VERBUM — Roadmap de implementação

Cada etapa termina com: testes passando, roteiro manual executado no Android (Expo Go ou development build), documentação atualizada e status registrado em IMPLEMENTATION_STATUS.md. Uma etapa só começa quando a anterior foi validada.

Estimativas são relativas (P = pequena, M = média, G = grande) e servem para ordenar, não para prometer prazo.

## Etapa 0 — Diagnóstico e documentação ✅

- Inspeção do protótipo, validação dos dados bíblicos, documentação permanente.
- **Saída:** decisões pendentes respondidas (ver DECISIONS.md, seção "Aguardando aprovação").

## Etapa 1 — Fundação técnica (M) — ✅ concluída (validada em aparelho físico em 28/11/2026)

- Mover o protótipo para `prototype/` (somente referência) e iniciar repositório Git.
- Criar projeto Expo (SDK estável atual) com TypeScript estrito, Expo Router, ESLint, Prettier, Jest.
- Tokens do design system (`src/theme/`) com tema claro; estrutura para tema escuro.
- Componentes base: Button, TextButton, IconButton, Card, ListGroup/ListItem, Tile, Chip, ProgressBar, Toast, EmptyState.
- Tab bar com as 5 áreas (telas vazias com título), cabeçalho com marca V e avatar.
- Fontes embarcadas (D-009) e ícones (D-013).
- Script `build-bible-db.ts`: gera `bible-blivre-2018.db` com normalização USFM, FTS5 e validação (66/1.189/31.102).
- ~~Script de migração de conteúdo (devocionais e planos → JSON)~~: adiado para as Etapas 3 e 5, onde o conteúdo é usado.
- **Critério de saída:** app abre no Android e iOS, navega pelas 5 abas, `typecheck`, `lint` e `test` limpos, banco bíblico validado por teste.
- **Situação:** concluída; checklist de 19 itens aprovado pelo responsável no aparelho.

## Etapa 2 — Bible Experience (G) — ✅ informada como concluída pelo responsável (29/11/2026); roteiro T-BIB sem resultados registrados

Dividida em 2.1 Bible Library · 2.2 Scripture Reader · 2.3 Verse Actions · 2.4 Bible Search · 2.5 Quality Assurance, com commit ao fim de cada parte (todas concluídas e testadas automaticamente).


- Lista de livros (AT/NT), grade de capítulos, leitor com tipografia editorial e ajuste de fonte.
- Colchetes editoriais ocultos na exibição.
- Capítulo anterior/próximo, posição de leitura salva, "Continuar leitura".
- Busca: livro, capítulo, versículo (Jo 3:16) e palavra (FTS5).
- Seleção de versículos e bottom sheet: grifar, favoritar, copiar, compartilhar, anotação, adicionar ao diário (o destino do diário é concluído na Etapa 4; aqui grava o registro).
- Histórico de leitura.
- **Critério de saída:** roteiros T-BIB de TESTING.md aprovados, offline em modo avião.

## Etapa 3 — Home & Devotional (M) — ✅ aprovada pelo responsável (29/11/2026)

Partes: 3.1 Daily Content Engine · 3.2 Home Experience · 3.3 Devotional Flow · 3.4 Bible & Journal Integration · 3.5 Progress & Completion · 3.6 Quality Assurance.

- Home: saudação pelo horário, data, calendário semanal, devocional do dia com capa e três estados, continuar leitura, sugestão de jornadas.
- Devocional em 4 etapas com retomada e conclusão; data editorial conforme D-012 e D-041.
- **Não incluídos nesta etapa** (o briefing da Etapa 3 não os pediu): onboarding (boas-vindas e nome) e o cartão "Palavra do dia" do protótipo. Ficam pendentes para uma etapa a definir.
- **Dependência editorial que continua:** orações dos 30 devocionais (D-020), introduções, perguntas de reflexão e curadoria dos trechos de leitura (D-038, D-039).

> **Ordem das próximas etapas:** o briefing da Etapa 3 chama a etapa seguinte de "Etapa 4 — Explore & Journeys". Por isso, Explorar passou a ser a Etapa 4 e o Diário completo a Etapa 5 (antes era o contrário).

## Etapa 4 — Explore & Journeys (M) — ✅ implementada (29/11/2026); aguarda validação no aparelho (roteiro T-EXP)

- Jornadas, estudos e "Bíblia em um ano" com as regras do protótipo.
- Conteúdo introdutório "Por onde começar".
- Cartão de jornada ativa na Home (hoje é um estado vazio funcional que leva a Explorar).
- Caminhada: jornada atual, planos, calendário, histórico (já há o histórico de devocionais concluídos), indicadores sem punição, tempo dedicado.

## Etapa 5 — Journal & Progress (M) — ✅ implementada (30/11/2026); aguarda validação no aparelho (roteiro T-JRN)

- Diário completo e Caminhada com dados reais. Ver IMPLEMENTATION_STATUS.md.

Escopo original:

- Lista, filtros (reflexões, orações, favoritos), busca local, criar/editar/excluir, rascunhos.
- Registros vinculados a referências (citação congelada) — já usados pela Bíblia e pelo devocional.
- Estado vazio com a ovelha.

## Etapa 6 — Authentication & Cloud (G) — 🔄 em andamento (6.1 a partir de 30/11/2026)

- **Escopo de plataforma (D-053):** v1.0 só Android, distribuída por APK; iOS, App Store, Google Play e login com Apple adiados.
- ✅ 6.1 Cloud Foundation (validada no projeto `verbum-dev` em 30/11/2026): migrações Postgres versionadas, RLS, cliente Supabase por variáveis de ambiente, tipos do banco remoto.
- ✅ 6.2 Experiência de autenticação (Google, e-mail, continuar sem conta), sessão e modo visitante — implementada; login real nas 6.3/6.4.
- 🔄 6.3 Google no Android (development build) — implementada e testada automaticamente em 01/12/2026; aguarda configuração externa (Google Cloud, EAS, Supabase) e teste com conta real (T-GOOGLE).
- 6.4 E-mail com código de 6 dígitos e SMTP.
- 6.5 Migração do visitante para a conta, só com confirmação · 6.6 Sincronização por entidade com fila persistente.
- 6.7 Conta: perfil, sincronização manual, sair, exclusão de conta via Edge Function.
- 6.8 Builds Android: release APK assinado e testes em aparelho (perfis `development` e `preview` já criados na 6.3, D-064).
- **Depende do responsável pelo produto:** criar o projeto Supabase, OAuth no Google Cloud, SMTP e conta Expo/EAS.
- Perfil completo e tema escuro continuam fora desta etapa (D-010 pendente).

## Etapa 7 — Qualidade para publicação (M)

- Lembrete diário local (notificações), se aprovado.
- Acessibilidade completa (VoiceOver, TalkBack, fontes grandes, alto contraste, reduzir movimento).
- Performance (NFR-01 a NFR-03), tamanho do app, consumo de memória no leitor.
- Política de privacidade, termos de uso, tela Sobre, créditos finais.
- Ícone do app, splash, imagens finais com procedência registrada.

## Etapa 8 — Beta e publicação (M)

- v1.0 (D-053): APK de release assinado, distribuído diretamente a testadores e usuários; mesma chave de assinatura em todas as atualizações.
- Adiados: conta Google Play e App Store, TestFlight, formulários das lojas (Data Safety, App Privacy), iOS.
- Correções do beta e lançamento.

## Fora do roadmap

Itens do escopo excluído (igrejas, grupos, comunidade, chat, IA, atlas, comparação de traduções, áudio, premium, anúncios).
