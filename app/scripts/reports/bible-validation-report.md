# Relatório de validação — banco bíblico

Gerado em 2026-12-13 por `app/scripts/build-bible-db.mjs`. **Não edite à mão**: rode `npm run build:bible`.

## Origem e integridade

| Item | Valor |
| --- | --- |
| Tradução | Bíblia Livre (BLIVRE), fevereiro de 2018 |
| Origem | eBible.org, identificador porbr2018 (via protótipo do VERBUM) |
| Arquivo-fonte | `prototype/dist/bible.js` |
| SHA-256 da fonte | `925c48e1a750423733ad8bb43310628e24e84720cf3803cda78caf3c78e395d3` |
| Errata | `app/scripts/data/errata-blivre-2018.json` — 507 correções — SHA-256 `dc7d6dcf30d6354f516119eaf42956b16715196d0dff41e75a0248fbe219bb90` |
| Banco gerado | `app/assets/db/bible-blivre-2018.db` (7.643.136 bytes) |
| SHA-256 do banco | `86d39840b97864f88e94b09b17665a2ce1b451c36a41645832b14dad1bd85a12` |
| Build ID / esquema | `578571c9d9184135` / 2 |

## Contagens

| Livros | AT | NT | Capítulos | Versículos | Versículos com colchetes editoriais |
| --- | --- | --- | --- | --- | --- |
| 66 | 39 | 27 | 1.189 | 31.102 | 4.838 |

## Verificações

| ID | Verificação | Resultado | Detalhe |
| --- | --- | --- | --- |
| V01 | Sem chaves duplicadas no texto-fonte (livro, capítulo ou versículo) | ✅ aprovado | — |
| V02 | Fonte com 66 livros na lista | ✅ aprovado | 66 |
| V03 | Texto com 66 livros | ✅ aprovado | 66 |
| V04 | Ordem canônica dos livros igual à da fonte (Gênesis → Apocalipse) | ✅ aprovado | — |
| V05 | Códigos USFM únicos | ✅ aprovado | — |
| V06 | 1189 capítulos e contagem por livro conforme o cânon | ✅ aprovado | 1189 capítulos |
| V07 | 31102 versículos | ✅ aprovado | 31102 |
| V08 | Sequência contínua de versículos em todos os capítulos | ✅ aprovado | — |
| V09 | Nenhum versículo vazio | ✅ aprovado | — |
| V10 | Nenhuma referência canônica duplicada após a normalização | ✅ aprovado | — |
| V11 | Colchetes editoriais balanceados | ✅ aprovado | — |
| V13 | Correções do VERBUM (D-068) aplicadas: 93 | ✅ aprovado | — |
| V12 | Todas as correções da errata estão presentes no texto | ✅ aprovado | — |
| V13 | Ambiguidades de abreviação resolvidas ("jó" → Jó, "jo" → João) | ✅ aprovado | jo: JOB/JHN → JHN |
| V14 | Texto gravado idêntico à fonte, byte a byte (31.102 comparações) | ✅ aprovado | 0 diferenças |
| V15 | integrity_check do SQLite | ✅ aprovado | — |
| V16 | Busca FTS5 encontra o mesmo resultado com e sem acento ("graça" = "graca") | ✅ aprovado | 150 / 150 versículos |
| V17 | Busca ignora colchetes editoriais (frase "seja com todos") | ✅ aprovado | 9 versículos |
| V18 | Índices de consulta criados (livro/capítulo/versículo, aliases, errata) | ✅ aprovado | sqlite_autoindex_meta_1, sqlite_autoindex_books_1, sqlite_autoindex_books_2, sqlite_autoindex_books_3, sqlite_autoindex_verses_1, idx_text_changes_ref |

## Identificadores

Códigos normalizados para USFM (o código anterior fica em `books.legacy_code`):

| Protótipo | USFM | Livro |
| --- | --- | --- |
| SOL | SNG | Cânticos |
| EZE | EZK | Ezequiel |
| JOE | JOL | Joel |
| NAH | NAM | Naum |
| MAR | MRK | Marcos |
| JOH | JHN | João |
| PHI | PHP | Filipenses |
| JAM | JAS | Tiago |
| 1JO | 1JN | 1 João |
| 2JO | 2JN | 2 João |
| 3JO | 3JN | 3 João |

Identificadores especiais do protótipo (`legacy_ids`): `salmo23` → `PSA.23`, `joao1` → `JHN.1`, `mateus6` → `MAT.6`.

## Ambiguidades de busca resolvidas

| Forma digitada (sem acento) | Livros possíveis | Resolvido para |
| --- | --- | --- |
| `jo` | JOB, JHN | JHN |

Regra: a forma exata digitada tem prioridade (`jó` → Jó); sem acento, `jo` → João (forma mais usada). Para Jó sem acento, use `job`.

## Pendências obrigatórias antes da publicação

- Comparação integral com o arquivo oficial da Bíblia Livre no eBible.org (D-003).
- Confirmação da licença aplicável à edição usada — CC BY 3.0 BR × 4.0 (D-019).
- Revisão humana das correções da errata que reconstroem trechos (D-018).
