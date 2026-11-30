# Etapa 6.1 — Auditoria das entidades locais para a nuvem

Data: 30/11/2026 · Base: `app/src/database/migrations.ts` (versão 6) e repositórios.

**Revisão das etapas anteriores:**

- **Etapa 5:** concluída, confirmada pelo responsável pelo produto. O roteiro T-JRN não foi registrado passo a passo.
- **Etapa 4:** o roteiro T-EXP ainda não foi executado.
- **Etapa 1:** validada no aparelho.
- **Automatizado:** 278 testes antes desta etapa e 305 depois da 6.1.

## Classificação

A classificação está no código (`app/src/cloud/entities.ts`) e é conferida pelo teste `tests/unit/remoteSchema.test.ts`. O teste falha se uma tabela local nova não for classificada.

| Entidade local | Conteúdo | Classificação | Tabela remota | Conflito (6.6) |
| --- | --- | --- | --- | --- |
| `settings` | tema, identidade ativa | **Local** (aparelho) | — | — |
| `owners` | visitante e contas deste aparelho | **Local** | — | — |
| `owner_settings` | nome, fonte, entrelinha e família do leitor | Sincroniza | `profiles` (nome) e `user_preferences` (leitor) | última alteração confirmada |
| `highlights` | grifo por versículo | Sincroniza | `highlights` | chave natural (versículo) |
| `favorites` | favorito por versículo | Sincroniza | `favorites` | chave natural |
| `verse_notes` | anotação (texto pessoal) | Sincroniza | `verse_notes` | texto: cópia em conflito |
| `journal_entries` | registros do Diário (texto pessoal) | Sincroniza | `journal_entries` | texto: cópia em conflito (D-008) |
| `journal_entry_refs` | passagens citadas (trecho congelado) | Sincroniza com o registro | `journal_entry_refs` | segue o registro |
| `journal_drafts` | rascunho em edição | **Local** (D-050) | — | — |
| `reading_position` | último capítulo aberto | **Local** (minimização) | — | — |
| `chapter_visits` | capítulos abertos e contagem | **Local** (rastro de navegação) | — | — |
| `chapter_completions` | capítulos marcados como lidos | Sincroniza | `chapter_completions` | progresso: une conclusões |
| `devotional_sessions` | devocional do dia (etapa, conclusão) | Sincroniza | `devotional_sessions` | progresso: etapa mais avançada, conclusão vence |
| `content_enrollments` | jornadas, estudos, planos, catálogo | Sincroniza | `content_enrollments` | progresso; jornada principal resolvida no aparelho |
| `content_step_completions` | etapas, lições e capítulos do plano | Sincroniza | `content_step_completions` | progresso: une conclusões |
| `saved_content` | conteúdos salvos | Sincroniza | `saved_content` | chave natural |
| `activity_log` | histórico de participação | Sincroniza (só inclusão) | `activity_log` | só inclusão, sem duplicar (id) |

Os itens que o briefing lista e onde cada um está:

- **Perfil:** em `owner_settings` (o nome) e `profiles`.
- **Histórico de leitura:** `chapter_visits` e `reading_position` ficam só no aparelho; a leitura concluída (`chapter_completions`) sincroniza.
- **Histórico espiritual:** é calculado a partir das tabelas de origem (D-051); só o `activity_log` é guardado.
- **Planos:** estão em `content_enrollments` e `content_step_completions` (D-045).

Nenhum agregado (progresso, contagens, semana) é guardado no servidor.

## Diferenças entre o aparelho e o servidor

| Aspecto | Aparelho (SQLite) | Servidor (Postgres) |
| --- | --- | --- |
| Dono | `owner_id` = `'guest'` ou UUID da conta | `owner_id uuid` = `auth.uid()`, referência a `auth.users`, imutável |
| Datas | texto ISO 8601 | `timestamptz`; `entry_date` e `editorial_date` como `date` |
| Jornada principal | `is_primary` 0/1 com índice único parcial | `boolean` sem índice único (resolvido no aparelho) |
| Estado de sincronização | `sync_state` (`clean`/`dirty`) | não existe (é do aparelho) |
| Busca do Diário | `search_text` normalizado | não existe (é recalculado no aparelho) |
| Revisão | só `journal_entries.revision` | `revision` em todas as tabelas (precisa aumentar a cada alteração) |
| Versão para sincronizar | — | `server_version` (sequência global do servidor) e `server_updated_at` |

**O que muda no aparelho na Etapa 6.6 (motor de sincronização):**

- `revision` local nas tabelas que ainda não têm a coluna;
- a fila persistente de operações;
- o checkpoint por tabela.

Tudo isso entra como migração aditiva (v7), sem apagar nem renomear nada.

## Dados sensíveis

O texto do Diário (`body`, `title`), as anotações (`verse_notes.body`) e o trecho citado (`quoted_text`) são pessoais e potencialmente sensíveis, pois revelam convicção religiosa (dado sensível na LGPD, art. 5º, II).

- **Proteções:**
  - só o dono acessa (RLS);
  - as mensagens de erro da API nunca são repassadas a logs (`describeCloudError`);
  - nenhum serviço de análise ou IA recebe esses dados;
  - não há criptografia de ponta a ponta: o servidor guarda o texto como o usuário escreveu, protegido em trânsito (HTTPS) e em repouso (criptografia de disco do provedor). Isso precisa constar na política de privacidade.
