# VERBUM — Conteúdo e licenciamento

Regra geral: nenhum conteúdo vai para produção sem procedência, licença e atribuição registradas aqui.

## 1. Texto bíblico — Bíblia Livre (BLIVRE)

### 1.1 Identificação

| Item | Valor |
| --- | --- |
| Tradução | Bíblia Livre (BLIVRE), edição de fevereiro de 2018 |
| Base | Atualização da tradução de João Ferreira de Almeida (1819), Textus Receptus |
| Autores / titulares | Diego Santos, Mario Sérgio e Marco Teles |
| Fonte usada no protótipo | eBible.org, identificador `porbr2018` |
| Arquivo no protótipo | `dist/bible.js` (4,1 MB, objetos `bibleBooks` e `bibleText`) |

### 1.2 Integridade (verificada em 28/11/2026)

| Verificação | Resultado |
| --- | --- |
| Livros | 66 ✅ |
| Capítulos | 1.189 ✅ (todos os livros com a contagem declarada) |
| Versículos | 31.102 ✅ |
| Versículos vazios | 0 ✅ |
| Lacunas na numeração | 0 ✅ |
| Versículos com colchetes editoriais | 4.838 (ocultados na exibição) |
| Conferência pontual com o eBible | Gênesis 41:1 idêntico ao publicado |
| Referências dos 30 devocionais | Todas existem no texto ✅ |

**Pendente:** comparação completa (diff) com o arquivo oficial do eBible para confirmar que as únicas diferenças são as da errata do VERBUM. O ambiente desta sessão não tem acesso de rede ao eBible; ver D-003.

**Atenção técnica:** 11 códigos de livro fogem do padrão USFM (ex.: `JOH` em vez de `JHN`) e o alias `jo` serve tanto para Jó quanto para João. Ver DATABASE_SCHEMA.md §1.

### 1.3 Licença — divergência encontrada ⚠️

| Fonte | Licença indicada |
| --- | --- |
| Protótipo (`app.js`, créditos) | CC BY 4.0 (link para a versão internacional) |
| Contexto oficial do projeto | CC BY 4.0 |
| Página de créditos da tradução no eBible (`porbr2018/copyright.htm`) | "Creative Commons Atribuição 4.0 Brasil", com texto de crédito sugerido |
| Página de detalhes do eBible (`find/details.php?id=porbr2018`) | Creative Commons Atribuição 3.0 Brasil (CC BY 3.0 BR) |

Observações:

- As duas variantes permitem uso, inclusive em app gratuito, e criação de obras derivadas (correções), **desde que** haja atribuição adequada e indicação de que houve modificação. Portanto, a divergência **não impede** o uso, mas o texto de crédito precisa estar correto.
- Não existe uma "CC BY 4.0 Brasil" oficial (a versão 4.0 não tem adaptações nacionais); a menção provavelmente se refere à 4.0 internacional.
- A própria Bíblia Livre pede que sempre se indique a data da versão usada (fevereiro de 2018), por ser um trabalho em andamento.

**Ação recomendada:** (1) baixar o arquivo oficial e ler a licença embutida nele (metadados USFM/copyright); (2) se possível, confirmar com os autores; (3) até lá, usar o crédito proposto em D-019, que cita os autores, a data, a fonte, a reprodução permitida com menção e as modificações do VERBUM.

### 1.4 Modificações feitas pelo VERBUM

Documentadas em `ERRATA-BIBLIA.md` do protótipo:

- 413 correções pontuais de ortografia e gramática em 394 versículos.
- Padronização de espaços junto à pontuação e a colchetes em 1.171 versículos.
- Total da rodada: 1.537 versículos alterados; mais a correção anterior em Apocalipse 6:1 ("Coreiro" → "Cordeiro").
- Nenhuma alteração de sentido doutrinário. Algumas correções reconstroem trechos com erro evidente (ex.: Levítico 24:10 "Naquela muita" → "Naquela ocasião,"); essas devem passar por revisão humana antes da publicação.

D-018 aprovada provisoriamente (28/11/2026): as correções são preservadas e ficam auditáveis em:

- `app/scripts/data/errata-blivre-2018.json` — as 413 correções documentadas (referência USFM, antes, depois) + a correção anterior de Apocalipse 6:1, extraídas de `prototype/ERRATA-BIBLIA.md`;
- tabela `text_changes` do banco `bible-blivre-2018.db`;
- teste automatizado que confirma que todas as 414 correções estão no texto.

**Limite atual:** o texto original anterior às correções não está no projeto. As 1.171 padronizações de espaçamento não têm registro individual. A reconstituição completa depende do arquivo oficial do eBible (D-003).

### 1.5 Atribuição no app

Perfil → Fontes, licenças e créditos. Ao copiar ou compartilhar um versículo, incluir a sigla da tradução: `— João 3:16 (BLIVRE)`.

## 2. Devocionais

| Item | Valor |
| --- | --- |
| Arquivo | `dist/devotionals.js` — 30 entradas `[livro, capítulo, versículo, título, reflexão]` |
| Base | C. H. Spurgeon, *Morning and Evening* (leituras matinais de janeiro), publicado no século XIX — domínio público |
| Fonte citada | ccel.org (`spurgeon/morn_eve`) |
| Natureza do texto no app | Adaptações curtas e originais em português, escritas para o VERBUM |
| Ciclo | 30 dias, a partir de 26/11/2026 |
| No app (Etapa 3) | `app/src/content/devotionals.json`, gerado por `app/scripts/build-devotionals.mjs` sem alterar título nem reflexão; registra o SHA-256 do arquivo de origem, a versão do conteúdo (`contentVersion`) e, por devocional, `editorialVersion` e `review` (status e campos pendentes) |
| Texto bíblico | Não é copiado: o versículo central e o trecho da Leitura são lidos do banco SQLite validado |

**Pendências de conteúdo:**

1. Escrever a etapa **Oração** para os 30 devocionais (requisito DEV-01, D-020). Até lá o app mostra só um convite à oração pessoal; ao preencher o campo `prayer`, a oração aparece sem mudar o fluxo.
2. Definir a passagem ampliada (Leitura) de cada dia: hoje é provisória — versículo central ± 2 (D-039) — e sinalizada como em revisão na tela.
2a. Introduções, temas, perguntas de reflexão, referências complementares e duração estimada: não existem no protótipo e não foram escritas (D-038).
3. Revisão editorial interdenominacional: Spurgeon foi pregador batista de tradição reformada; as adaptações atuais são pastorais e sem pontos de disputa, mas toda nova adaptação deve evitar temas controversos entre denominações.
4. Marcar sempre, na interface, o que é texto bíblico e o que é reflexão.

## 3. Jornadas e estudos

**No app (Etapa 4):** `app/src/content/explore.json` e `plan-biblia-em-um-ano.json`, gerados por `app/scripts/build-explore.mjs` sem alterar o texto; auditoria em `app/scripts/reports/explore-content-report.md`. Pendências editoriais: objetivo espiritual, introdução, oração, tema e duração estimada de cada jornada e estudo (não existem e não foram escritos); revisão editorial das orientações de "Como ler a Bíblia" e das perguntas de reflexão (status `prototype`). As explicações aparecem rotuladas como "Explicação", separadas do texto bíblico.

Conteúdo original do VERBUM, em `app.js` do protótipo:

| Plano | Tipo | Leituras |
| --- | --- | --- |
| Primeiros passos na fé | Jornada | 3 (João 1, Salmo 23, Mateus 6) |
| Descanso para a alma | Jornada | 2 (Salmo 23, Mateus 6) |
| A luz em João | Estudo | 1 (João 1) |
| Conhecendo Jesus | Jornada | 7 trechos de Marcos |
| Como ler a Bíblia | Estudo | 3 (Lc 10:25–37, Ne 8:1–8, Tg 1:19–25) |
| Bíblia em um ano | Plano | 365 dias |

Jornadas sugeridas no contexto ainda sem conteúdo: Aprendendo a orar, Encontrando paz, Fortalecendo a fé, Conhecendo os Salmos, Sabedoria para o cotidiano. **Catálogo editorial final: pendente de aprovação.** Todo conteúdo precisa de referências verificáveis (teste automatizado garante que cada referência existe).

## 4. Imagens

Inventário completo (nome, localização, finalidade, origem, licença e status): [ASSET_INVENTORY.md](ASSET_INVENTORY.md).

As cinco imagens aprovadas do protótipo foram reaproveitadas sem alteração e continuam **pendentes de verificação** de origem e licença. Elas bloqueiam a publicação até essa verificação.

A ovelha animada (D-060) é um desenho vetorial próprio do projeto. Como reproduz a personagem da `ovelha.webp`, a liberação dela depende da verificação da imagem original.

## 5. Software de terceiros

| Componente | Licença | Observação |
| --- | --- | --- |
| supabase-js 2.89.0 (protótipo web, `dist/vendor`) | MIT | Arquivo de licença incluído |
| Source Serif 4 (D-009), via `@expo-google-fonts/source-serif-4` | SIL Open Font License 1.1 | © The Source Serif 4 Project Authors; aviso a incluir nos créditos |
| Lucide React Native (D-013) | ISC | Aviso a incluir nos créditos |
| Expo, React Native, Zustand e demais dependências | MIT (em sua maioria) | Gerar a lista completa de licenças antes da publicação |
| Ícone provisório do app | Criação do projeto, a partir do símbolo V | Substituir pelo logotipo oficial |

## 6. Documentos legais pendentes

Política de privacidade (LGPD: dados coletados, finalidade, base legal, retenção, exclusão, contato do controlador) e Termos de uso. Ambos precisam de revisão por profissional qualificado antes da publicação.
