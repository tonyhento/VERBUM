# Etapa 5 — Auditoria dos dados existentes (5.1)

Data: 29/11/2026. Banco do usuário na versão 5 antes desta etapa.

## Estado real da Etapa 4

Implementada (commits `2756174` a `0cfd5de`); 247 testes em 32 suítes aprovados em duas execuções; `expo export` Android/iOS sem erros; capturas web comparadas ao protótipo. **O roteiro T-EXP não foi executado em aparelho físico** — Explorar continua aguardando validação do responsável, assim como T-BIB (Etapa 2).

## O que já existe e como a Etapa 5 usa

| Dado | Onde está | Situação | Uso na Etapa 5 |
| --- | --- | --- | --- |
| Versículos adicionados ao Diário | `journal_entries` (`source = 'bible'`) + `journal_entry_refs` (referência, edição, texto citado) | Completo | Categoria `verse`; aparecem no Diário com abertura no leitor |
| Anotações bíblicas | `verse_notes` | Independente | Continuam separadas; excluir registro não as toca |
| Grifos e favoritos | `highlights`, `favorites` | Independente | Idem |
| Reflexões e orações dos devocionais | `journal_entries` (`source = 'devotional'`, `source_ref = <devocional>@<data>`) | Completo | Categorias `reflection`/`prayer`; voltar ao devocional da data |
| Reflexões de jornadas, estudos e catálogo | `journal_entries` (`source = 'plan'`, `source_ref = <tipo>:<id>/<etapa>`) | Completo | Voltar à etapa ou ao devocional do catálogo |
| Orações pessoais (escritas livremente) | — | Não existia | Criação no Diário (`source = 'free'`) |
| Sessões de devocional | `devotional_sessions` (`completed_at`) | Completo | Devocionais concluídos |
| Histórico bíblico | `chapter_visits` (aberturas, `open_count`), `reading_position` | Completo | Capítulos visitados e revisitados (não contam como lidos) |
| Capítulos concluídos | `chapter_completions` (único por capítulo; desmarcar = `deleted_at`) | Completo | Progresso bíblico (capítulos únicos) |
| Jornadas, estudos, planos e catálogo | `content_enrollments` (status, principal, datas) | Completo | Ativos, pausados, concluídos; principal igual ao Início |
| Etapas, lições e capítulos do plano | `content_step_completions` | Completo | Etapas, lições e dias do plano concluídos |
| Conteúdos salvos | `saved_content` | Completo | Não entram na Caminhada (salvar não é atividade) |
| Histórico de participação | `activity_log` | Completo | Auditoria; a linha do tempo usa as tabelas de origem para não duplicar |

## Lacunas e complementos (migração v6, só aditiva)

- `journal_entries`: categoria editável (`category`), `title`, data do registro (`entry_date`), `revision` e `search_text` (busca sem acentos). Backfill dos registros antigos dentro da migração; `search_text` é preenchido na primeira busca.
- `journal_drafts`: rascunhos locais por identidade (não sincronizados).
- Índices por data em `chapter_completions`, `content_step_completions` e `devotional_sessions` para os indicadores.

Nenhuma tabela foi recriada ou removida; nenhum sistema paralelo foi criado. Decisões: D-048 a D-052.

## Limitações encontradas

- `chapter_completions` guarda só a última marcação de cada capítulo: desmarcar e marcar de novo move a data; releituras aparecem pelas visitas, não como novas conclusões.
- Não há medição de duração (tempo de leitura ou oração) nem indicador de sequência anterior: ambos ficam fora (D-051).
