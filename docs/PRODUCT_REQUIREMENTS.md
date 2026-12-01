# VERBUM — Requisitos de produto (v1.0)

Cada requisito tem um ID estável. A coluna **Protótipo** indica o que já existe no protótipo web (`dist/`), conforme a inspeção de 28/11/2026:

- **Real** — funciona no protótipo e pode servir de referência direta.
- **Parcial** — existe, mas não atende ao requisito completo.
- **Ausente** — não existe no protótipo.

O status de implementação no app nativo fica em [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).

Prioridade: **P0** obrigatório para publicar · **P1** desejado na 1.0 · **P2** pode ficar para 1.x.

## AUTH — Autenticação e onboarding

| ID | Requisito | Prioridade | Protótipo |
| --- | --- | --- | --- |
| AUTH-01 | Entrar como visitante sem qualquer cadastro | P0 | Real |
| AUTH-02 | Informar o nome (até 30 caracteres), editável depois | P0 | Real |
| AUTH-03 | Continuar com Google (Supabase Auth) | P0 | Parcial — login nativo Android implementado e testado automaticamente (6.3, D-062); aguarda configuração externa e teste com conta real |
| AUTH-04 | Criar conta própria e entrar em conta existente | P0 | Ausente — método a definir (D-004) |
| AUTH-05 | Login equivalente exigido pela App Store quando houver login social (Guideline 4.8) | **Adiado** (iOS fora da v1.0 — D-053, D-005) | Ausente |
| AUTH-06 | Etapas opcionais de configuração inicial (ex.: lembrete diário, tamanho da fonte), todas puláveis | P1 | Ausente |
| AUTH-07 | Vincular depois a experiência local a uma conta, com importação explícita | P0 | Real (web) |
| AUTH-08 | Nenhuma funcionalidade essencial bloqueada por falta de conta | P0 | Real |
| AUTH-09 | Onboarding breve: no máximo 3 telas até a Home | P0 | Real (2 telas) |

## HOME — Início

| ID | Requisito | Prioridade | Protótipo |
| --- | --- | --- | --- |
| HOME-01 | Saudação personalizada com o nome | P0 | Real |
| HOME-02 | Data atual por extenso | P0 | Real |
| HOME-03 | Calendário semanal com dias de atividade | P1 | Ausente |
| HOME-04 | Palavra do dia | P0 | Real |
| HOME-05 | Devocional do dia com capa | P0 | Real |
| HOME-06 | Continuar última leitura | P0 | Real |
| HOME-07 | Jornada espiritual atual | P0 | Parcial — fixa em "Primeiros passos na fé" |
| HOME-08 | Acesso ao perfil | P0 | Real |
| HOME-09 | Priorizar o que é relevante no dia (sem exibir todas as funções) | P0 | Real |

## DEV — Devocional diário

| ID | Requisito | Prioridade | Protótipo |
| --- | --- | --- | --- |
| DEV-01 | Experiência guiada em 4 etapas: Palavra, Leitura, Reflexão, Oração | P0 | Parcial — tem "Para ler" e "Para refletir"; falta a etapa de Oração e a separação Palavra/Leitura |
| DEV-02 | Iniciar, continuar (retomar a etapa) e concluir | P0 | Parcial — apenas concluir |
| DEV-03 | Um devocional por dia, com troca na virada do dia editorial | P0 | Real (ciclo de 30 dias) |
| DEV-04 | Imagem de capa variando conforme conteúdo e dia, com curadoria | P1 | Parcial — 4 capas em rodízio por dia, não por conteúdo |
| DEV-05 | Levar a reflexão ao Diário a partir do devocional | P0 | Parcial — abre o Diário sem vincular a referência |
| DEV-06 | Créditos do conteúdo devocional no Perfil | P0 | Real |

## BIB — Bíblia

| ID | Requisito | Prioridade | Protótipo |
| --- | --- | --- | --- |
| BIB-01 | 66 livros, 1.189 capítulos, 31.102 versículos | P0 | Real (verificado) |
| BIB-02 | Leitura offline | P0 | Real (dados embutidos) |
| BIB-03 | Navegar entre livros e capítulos | P0 | Real |
| BIB-04 | Buscar por livro e capítulo | P0 | Real |
| BIB-05 | Buscar por referência de versículo (ex.: Jo 3:16) | P0 | Ausente |
| BIB-06 | Buscar por palavra no texto | P0 | Ausente |
| BIB-07 | Continuar última leitura (com posição do versículo) | P0 | Parcial — guarda só o capítulo |
| BIB-08 | Histórico de leitura | P1 | Ausente |
| BIB-09 | Favoritos por versículo | P0 | Parcial — "salvar" é por capítulo |
| BIB-10 | Grifos por versículo | P0 | Real (1 cor) |
| BIB-11 | Anotações vinculadas a versículos | P0 | Ausente |
| BIB-12 | Compartilhar versículo (texto + referência + atribuição) | P0 | Ausente |
| BIB-13 | Copiar versículo | P0 | Ausente |
| BIB-14 | Ajuste do tamanho da fonte | P0 | Real (18–32 px) |
| BIB-15 | Personalização de leitura (espaçamento, fonte serifada/sem serifa) | P2 | Ausente |
| BIB-16 | Temas claro e escuro | P0 | Ausente (somente claro) |
| BIB-17 | Ocultar colchetes editoriais na exibição | P0 | Real |
| BIB-18 | Seleção de um ou mais versículos com ações contextuais | P0 | Parcial — um versículo por vez |

### Ações contextuais do versículo (BIB-18)

Ao selecionar um versículo: **Grifar · Favoritar · Copiar · Compartilhar · Adicionar anotação · Adicionar ao diário · Remover grifo/favorito**. Grifar e adicionar ao diário são independentes (ex.: Gênesis 41:5 pode ser grifado e, separadamente, enviado ao diário). O registro no diário guarda referência, texto do versículo e a reflexão pessoal.

## EXP — Explorar

| ID | Requisito | Prioridade | Protótipo |
| --- | --- | --- | --- |
| EXP-01 | Jornadas espirituais | P0 | Real (3 jornadas) |
| EXP-02 | Planos de leitura | P0 | Real (Bíblia em um ano) |
| EXP-03 | Devocionais | P1 | Ausente como catálogo |
| EXP-04 | Conteúdos introdutórios ("por onde começar") | P0 | Parcial — estudo "Como ler a Bíblia" |
| EXP-05 | Estudos por tema | P1 | Real (2 estudos) |
| EXP-06 | Todo conteúdo com referências bíblicas verificáveis | P0 | Real |
| EXP-07 | Próximo passo sugerido ao concluir | P1 | Real |

Catálogo editorial final: pendente (ver CONTENT_AND_LICENSING.md).

## DIA — Diário

| ID | Requisito | Prioridade | Protótipo |
| --- | --- | --- | --- |
| DIA-01 | Criar, editar e excluir registros | P0 | Real |
| DIA-02 | Adicionar versículos direto da Bíblia | P0 | Real |
| DIA-03 | Tipos de registro: reflexão e oração | P0 | Parcial — só reflexão |
| DIA-04 | Consultar registros anteriores | P0 | Real |
| DIA-05 | Organizar e localizar (busca, filtro por tipo, por livro) | P1 | Retirado da v1.0 pelo responsável (D-061): o Diário é uma lista por período |
| DIA-06 | Rascunho preservado automaticamente | P0 | Real |
| DIA-07 | Estado vazio com a ovelha | P0 | Real |
| DIA-08 | Nenhum compartilhamento público | P0 | Real |
| DIA-09 | Registros mantêm vínculo estruturado com a referência | P0 | Parcial — referência só como texto inicial |

## CAM — Caminhada

| ID | Requisito | Prioridade | Protótipo |
| --- | --- | --- | --- |
| CAM-01 | Jornada atual e planos em andamento | P0 | Ausente (aba inexistente) |
| CAM-02 | Progresso de leitura da Bíblia | P0 | Parcial — só no plano anual |
| CAM-03 | Calendário de atividades | P1 | Ausente |
| CAM-04 | Histórico espiritual (devocionais, reflexões, orações) | P1 | Ausente |
| CAM-05 | Indicadores de consistência sem punição | P1 | Ausente |
| CAM-06 | Tempo dedicado aos momentos espirituais | P2 | Ausente |
| CAM-07 | Sem rankings, sequências punitivas ou culpa | P0 | — |

## PER — Perfil e configurações

| ID | Requisito | Prioridade | Protótipo |
| --- | --- | --- | --- |
| PER-01 | Informações da conta e edição do nome | P0 | Real |
| PER-02 | Preferências de leitura | P1 | Parcial |
| PER-03 | Tema claro/escuro/sistema | P0 | Ausente |
| PER-04 | Notificações (lembrete diário local) | P1 | Ausente |
| PER-05 | Preferências de sincronização | P1 | Parcial |
| PER-06 | Gerenciamento da conta e saída | P0 | Parcial |
| PER-07 | Exclusão de conta no app (exigência das lojas) | P0 | Ausente |
| PER-08 | Política de privacidade e termos de uso | P0 | Ausente |
| PER-09 | Sobre o VERBUM | P1 | Ausente |
| PER-10 | Fontes, licenças e créditos | P0 | Real |
| PER-11 | Exportar meus dados (diário) | P1 | Ausente — proposta (D-017) |

## NFR — Requisitos não funcionais

| ID | Requisito |
| --- | --- |
| NFR-01 | Abertura a frio até a Home em ≤ 2 s em aparelho Android intermediário |
| NFR-02 | Abrir um capítulo em ≤ 150 ms após a primeira carga |
| NFR-03 | Busca por palavra em ≤ 300 ms (FTS5) |
| NFR-04 | Funcionamento 100% offline para Bíblia, devocionais, diário e progresso |
| NFR-05 | Acessibilidade: VoiceOver/TalkBack, Dynamic Type, contraste AA, alvos ≥ 44 pt |
| NFR-06 | Isolamento de dados por conta via RLS; nenhum segredo no cliente |
| NFR-07 | Nenhuma perda de dados local por falha de rede ou conflito de sincronização |
| NFR-08 | ~~Paridade funcional Android/iOS~~ — adiado: a v1.0 é só Android (D-053); o código continua multiplataforma |
| NFR-09 | LGPD: base legal, finalidade, exclusão e portabilidade dos dados |

## Escopo excluído

Não implementar na 1.0: descoberta de igrejas, grupos de estudos, comunidades públicas, rede social, chat entre usuários, IA conversacional, atlas bíblico, comparação avançada de traduções, Bíblia em áudio, assinaturas premium, publicidade. Descoberta de igrejas e grupos de estudos também estão fora do roadmap atual. Qualquer adição exige aprovação registrada em DECISIONS.md.
