# Auditoria do conteúdo de Explorar

Gerado por `scripts/build-explore.mjs` em 2026-11-30 a partir de `prototype/dist/app.js` (SHA-256 `61c72391c36e9a0e7087b72cf48eac06f2d5f2ec75409348e05f4551ab61912f`).

## Inventário

| Conteúdo | Tipo | Etapas | Explicação | Pergunta | Objetivo · introdução · oração · duração | Capa (imagem aprovada) |
| --- | --- | --- | --- | --- | --- | --- |
| Primeiros passos na fé | Jornada | 3 | Não | Sim | Não existem (pendentes) | livro |
| Descanso para a alma | Jornada | 2 | Não | Sim | Não existem (pendentes) | vale |
| A luz em João | Estudo | 1 | Não | Sim | Não existem (pendentes) | paginas |
| Conhecendo Jesus | Jornada | 7 | Não | Sim | Não existem (pendentes) | arco |
| Como ler a Bíblia | Estudo | 3 | Sim | Sim | Não existem (pendentes) | livro |
| Bíblia em um ano | Plano | 365 dias | — | — | — | paginas |
| Devocionais | Catálogo | 30 | — | — | Ver devotionals.json | por devocional |

## Referências por etapa (conferidas no banco)

**Primeiros passos na fé**: João 1 · Salmos 23 · Mateus 6

**Descanso para a alma**: Salmos 23 · Mateus 6

**A luz em João**: João 1

**Conhecendo Jesus**: Marcos 1:14–20 · Marcos 2:13–17 · Marcos 4:35–41 · Marcos 8:27–38 · Marcos 10:35–45 · Marcos 15:33–39 · Marcos 16:1–8

**Como ler a Bíblia**: Lucas 10:25–37 · Neemias 8:1–8 · Tiago 1:19–25

## Plano Bíblia em um ano

| Verificação | Resultado |
| --- | --- |
| Capítulos no banco | 1189 |
| Capítulos cobertos pelo plano | 1189 |
| Duplicações | 0 |
| Dias vazios | 0 |
| Capítulos por dia | 3 a 4 |
| Ordem canônica (Gênesis → Apocalipse) | Sim |

## Simulações e pendências do protótipo

- Nenhuma jornada ou estudo tem imagem própria; as capas reutilizam as 4 imagens aprovadas (procedência ainda pendente).
- Objetivo espiritual, introdução, oração, tema e duração estimada não existem e não foram escritos.
- "Primeiros passos na fé", "Descanso para a alma" e "A luz em João" usam capítulos inteiros (João 1 tem 51 versículos).
- O protótipo mostrava "Plano anual · 0/365 dias" sem persistência real por identidade; agora o progresso vem do SQLite.
