# VERBUM — Estratégia de testes

Nenhuma funcionalidade é marcada como `Implementado` sem a evidência descrita aqui.

## 0. Tipos de evidência

Todo resultado registrado neste documento indica de onde veio:

| Tipo | Quem executa | Exemplo |
| --- | --- | --- |
| **Automatizado** | `npm run verify` (Jest, TypeScript, ESLint) | Testes de unidade, dados e integração com SQLite real |
| **Ambiente simulado** | Ferramentas sem aparelho | Metro, `expo export`, adaptador `node:sqlite`, `renderRouter` |
| **Aparelho real** | Responsável pelo produto, no Expo Go | Roteiros T-FND, T-BIB |

Testes em aparelho só são registrados quando o responsável informa o resultado.

## 1. Camadas

| Camada | Ferramenta | O que cobre |
| --- | --- | --- |
| Estática | TypeScript (`tsc --noEmit`), ESLint | Tipos e padrões em todo commit |
| Unidade | Jest + `jest-expo` | Funções puras: referências, data editorial, plano anual, remoção de colchetes, merge de sincronização |
| Dados | Jest + SQLite em memória | Build do banco bíblico, migrações, repositórios, FTS5 |
| Componentes | React Native Testing Library | Telas e componentes com rótulos de acessibilidade |
| Ponta a ponta | Maestro | Fluxos críticos em emulador Android (iOS adiado — D-053) |
| Segurança | Testes SQL no Supabase (duas contas) | RLS: uma conta não lê nem altera dados da outra |
| Manual | Roteiros abaixo, em aparelho real | Toque, háptica, legibilidade, desempenho |

## 2. Testes de conteúdo (obrigatórios no CI)

- **T-CON-01** Banco bíblico: 66 livros, 1.189 capítulos, 31.102 versículos, sem vazios, numeração contínua, checksum igual ao registrado.
- **T-CON-02** Toda referência de devocional, jornada e estudo existe no banco.
- **T-CON-03** Plano anual: 365 dias, todos os 1.189 capítulos exatamente uma vez, em ordem canônica, 3 ou 4 capítulos por dia.
- **T-CON-04** Errata: cada correção encontra o texto "antes" na fonte e produz o "depois" esperado.
- **T-CON-05** Nenhum texto exibido contém `[` ou `]`.

## 3. Testes unitários essenciais

- `parseReference`: "Jo 3:16", "joão 3 16", "Gn 41", "1Co 13:4-7", "Sl 23", "jó 1" (Jó, não João).
- `editorialDate`: virada à meia-noite no fuso configurado; ciclo ancorado em 26/11/2026; datas anteriores ao início.
- `annualProgress`: dia pendente, avanço só com o dia completo, desmarcação, plano concluído.
- `stripEditorialBrackets`: colchetes simples, múltiplos, adjacentes à pontuação.
- Sincronização: merge sem perda, conflito no diário gera cópia, exclusão lógica propaga.

## 4. Roteiros manuais

### T-BIB — Bíblia
Roteiro completo de validação no aparelho: §9.

### T-DEV — Devocional
Roteiro completo no aparelho: §10.

### T-DIA — Diário
Criar reflexão e oração; editar; excluir com confirmação; rascunho sobrevive ao fechamento forçado do app; estado vazio mostra a ovelha.

### T-PLN — Planos
Concluir o dia 1 do plano anual marcando capítulo a capítulo; tentar marcar o dia 2 antes de concluir o dia 1 (não permitido); rever dia anterior.

### T-SYNC — Conta e sincronização (Etapa 6)
1. Como visitante, criar dados; entrar com conta; importar; conferir no segundo aparelho com a mesma conta.
2. Entrar com uma segunda conta: nenhum dado da primeira aparece.
3. Editar o mesmo registro offline em dois aparelhos; reconectar: nenhuma perda (cópia em conflito).
4. Sair da conta: dados de visitante deste aparelho voltam.
5. Excluir conta: dados removidos do servidor; app volta ao modo visitante.

### T-A11Y — Acessibilidade
VoiceOver e TalkBack navegam todas as telas com rótulos em português; fonte do sistema no máximo sem cortes; alto contraste; reduzir movimento.

### T-PERF — Desempenho
Abertura a frio ≤ 2 s; troca de capítulo ≤ 150 ms; busca por palavra ≤ 300 ms (Android intermediário).

## 5. Matriz de aparelhos

Mínimo (v1.0, só Android — D-053): 1 Android intermediário real, tela pequena (≈ 5,4") e grande (≈ 6,7"), Android 10 ou mais recente; tablet opcional. iPhone fora da v1.0.

## 6. Comandos (pasta `app/`)

```
npm run verify      # typecheck (app + testes) + lint + testes
npm run typecheck
npm run lint
npm test
npm run doctor      # expo-doctor, precisa de internet
```

E2E (Maestro) ainda não configurado: não há Maestro neste ambiente. Os fluxos da Etapa 2 estão cobertos por testes de integração com as rotas reais e pelo roteiro T-BIB no aparelho.

## 7. Suítes existentes — 368 testes em 44 suítes (Etapas 1 a 6.3)

| Arquivo | Cobre |
| --- | --- |
| `tests/integration/app.test.tsx` | App inteiro com rotas reais e bancos SQLite reais: inicialização, versículo lido do banco, 3 abas (D-058) com rótulo, ícone e seleção, atalhos do Perfil para Diário/Caminhada/Explorar com voltar, navegação entre as abas, Perfil → Configurações, rota de entrada, erro de inicialização com nova tentativa |
| `tests/data/bibleDatabase.test.ts` | T-CON-01/04: contagens, SHA-256 = manifesto, ordem dos livros, sequência de versículos, versículos de controle, FTS5, errata |
| `tests/data/bibleRepository.test.ts` | Repositório real: metadados, livros, aliases (Jó × João, Jn = Jonas), capítulos, versículo, busca com e sem acento, entradas inválidas |
| `tests/data/openDatabases.test.ts` | Abertura no app: cópia do banco empacotado, somente leitura, recópia ao mudar de versão, banco do usuário separado e migrado |
| `tests/data/userDatabase.test.ts` | Migrações (criação, idempotência, v1 → v2), isolamento por identidade, persistência após reabrir, rollback em falha |
| `tests/data/validationReport.test.ts` | Relatório de validação: coerente com o banco, todas as verificações aprovadas, hash da fonte, pendências registradas |
| `tests/unit/books.test.ts` · `reference.test.ts` · `legacy.test.ts` | Livros, referências canônicas, compatibilidade com identificadores do protótipo |
| `tests/unit/search.test.ts` | Montagem segura da consulta FTS, frase entre aspas, destaque sem acento |
| `tests/unit/referenceQuery.test.ts` | 16 formatos de referência, Jó × João × Jonas, texto ≠ referência, capítulo inexistente, busca de livros |
| `tests/unit/selection.test.ts` | Seleção contínua: estender, encolher, limpar; anotações que tocam o trecho |
| `tests/data/userBibleData.test.ts` | Repositórios da Etapa 2 no SQLite real: UUID v7, grifos (5 cores, troca, remoção independente), favoritos, anotações por trecho, Diário com citação congelada, posição, visitas, lidos, isolamento por identidade, persistência |
| `tests/data/allChapters.test.ts` | Primeiro e último capítulo dos 66 livros; navegação "próximo" percorre os 1.189 capítulos |
| `tests/integration/reader.test.tsx` | Leitor: texto integral sem colchetes, lido × aberto, anterior/próximo atravessando livros, último capítulo, Obadias, seletor, ir ao versículo e "Continuar leitura", aparência restaurada após reiniciar, passagem inexistente |
| `tests/integration/verseActions.test.tsx` | Seleção de trecho, copiar e compartilhar com referência, grifar/trocar cor/remover sem afetar favorito e anotação, anotação criar/editar/excluir, Diário (gravação, lista, consulta, abrir na Bíblia), listas e estados vazios |
| `tests/integration/search.test.tsx` | Orientação inicial, Jo 3:16, genesis 41:5, Salmos 23, Jó/João/Jonas, Graça = Graca com destaque e paginação, frase exata, passagem inexistente, nada encontrado |
| `tests/unit/verseText.test.ts` | Remoção de colchetes editoriais |
| `tests/unit/editorialDate.test.ts` | Data local (D-012) e ciclo |
| `tests/unit/theme.test.ts` · `fonts.test.ts` | Contraste AA (14 pares por tema + 5 grifos por tema), cores institucionais, fontes e limites do leitor |
| `tests/unit/preferencesStore.test.ts` | Preferências espelham o SQLite, com aparelho e identidade separados |
| `tests/unit/devotionalContent.test.ts` | 30 devocionais: ids estáveis, título e reflexão idênticos ao protótipo, nada de texto bíblico nem oração inventada, referências e trechos válidos, capas sem repetição em dias seguidos, procedência; data → devocional (ciclo, mês, ano, antes do início) |
| `tests/unit/week.test.ts` | Semana de segunda a domingo, troca de mês e ano, ano bissexto, rótulo do mês, dias futuros, saudação por horário e nome |
| `tests/data/devotionalData.test.ts` | Sessões no SQLite real: abrir idempotente, etapa mais avançada, conclusão permanente após reabrir, semana, isolamento, data inválida; Diário idempotente; migração v3 → v4 preserva o Diário |
| `tests/integration/home.test.tsx` | Home: primeiro acesso, estados reais (em andamento, concluído, última leitura), dia anterior, dias futuros e semana seguinte bloqueados |
| `tests/integration/devotional.test.tsx` | Fluxo completo: começar pela Home, Palavra do SQLite, sem barra de abas, sair e retomar (inclusive após reiniciar), Leitura com os registros do leitor e retorno, Reflexão e Oração no Diário sem duplicar, conclusão e Home atualizada, revisita sem duplicar, datas futuras e inválidas |
| `tests/unit/exploreCatalog.test.ts` | Catálogo idêntico ao protótipo (títulos, lições, perguntas, orientações), ids estáveis, nada inventado, passagens no banco, plano anual (365 dias, 1.189 capítulos únicos), busca local |
| `tests/data/contentData.test.ts` | Participação idempotente, jornada principal, abrir ≠ concluir, conclusão e reabertura do arquivo, pausa/encerramento/recomeço com histórico, plano (marcar/desmarcar), salvos, isolamento, catálogo × diário, migração v4 → v5 |
| `tests/integration/explore.test.tsx` | Explorar, jornada com passagem do banco e Diário, Início com a jornada principal, pausa e encerramento com confirmação, plano (dia atual e dias seguintes), busca, salvos, devocional pelo catálogo, origem no Diário |
| `tests/data/journalData.test.ts` | Migração v6 preserva registros antigos (categoria, data, revisão), criar/editar/excluir, passagens bíblicas imutáveis, exclusão independente de grifos/favoritos/anotações, idempotência pelo devocional, ordenação e paginação, filtros e contagens, busca parametrizada, rascunhos persistentes, isolamento |
| `tests/data/progressData.test.ts` | Resumo da semana (só ações explícitas, sem duplicar, edição não conta), progresso bíblico por capítulos únicos (1.189 / 929 / 260, limite de 100%), dia de plano, histórico paginado sem texto pessoal, isolamento, grade do mês começando na segunda, deduplicação |
| `tests/integration/journal.test.tsx` | Diário vazio com a ovelha, criação com categoria/título/passagem, passagem inexistente, rascunho (salvamento automático, saída, recuperação), lista agrupada, filtros, busca, registro da Bíblia (citação, edição, leitor, exclusão com confirmação), origem de jornada e devocional |
| `tests/integration/walk.test.tsx` | Caminhada no primeiro acesso (sem dados fictícios, nada negativo) e com atividade real (semana, calendário, Bíblia, jornada igual ao Início, histórico sem texto pessoal) |
| `tests/unit/cloudConfig.test.ts` | Configuração do Supabase (não configurado, pronto, incompleto, URL insegura), recusa de secret e service_role, cliente só com armazenamento definido, classificação de falhas (offline, tempo, 401, 403, 409, 429, 5xx) sem expor mensagens do servidor |
| `tests/unit/remoteSchema.test.ts` | Toda tabela local classificada (sincroniza ou fica no aparelho); colunas tipadas = migrações SQL; tabelas remotas na lista protegida por RLS; sem texto bíblico no servidor; sem DELETE nem acesso anon |
| `tests/unit/noSecrets.test.ts` | Nenhum JWT, secret key, publishable key fixa, URL de projeto, chave privada, segredo OAuth, Client ID do Google fixo ou arquivo de credencial do Google no código do app; só variáveis `EXPO_PUBLIC_*` (inclui `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`); Google só com escopos básicos, sem acesso offline e sem `console.*` |
| `tests/unit/googleSignIn.test.ts` | Entrar com Google (6.3) com seleção nativa e Supabase simulados: Client ID validado; disponibilidade (sem Supabase, sem Client ID, Expo Go, pronto); sucesso com token entregue ao Supabase e identidade ativada; configuração única com escopos básicos; cancelar; toques repetidos = uma tentativa; IN_PROGRESS; sem Play Services; sem internet no Google (7) e no Supabase; DEVELOPER_ERROR (10) e token ausente = configuração errada; token recusado; serviço fora do ar ou limite; conta do Google esquecida após falha; token nunca em log |
| `tests/unit/secureStorage.test.ts` | Sessão no armazenamento seguro em pedaços aceitos (≤ 2048 bytes, chaves válidas), limpeza ao encolher e ao remover, pedaço perdido descarta a sessão |
| `tests/data/session.test.ts` | Sessão × identidade com SQLite real e cliente simulado: sem nuvem = visitante; restaurar; renovação só em primeiro plano; sem internet mantém a conta; sessão recusada → "encerrada" sem apagar dados; sair (com e sem internet) → visitante, dados isolados; outra conta não vê nada; renovação de outra identidade ignorada. 6.3: entrar com Google a partir do visitante ativa a conta na hora, sem tocar nos registros do visitante; SIGNED_IN posterior só confirma; reabrir restaura a conta Google com o nome; sair esquece a conta do Google mesmo se isso falhar |
| `tests/integration/account.test.tsx` | Perfil visitante; entrar com Google e e-mail "em breve" (desabilitados), benefícios, sem Apple; conta conectada com saída confirmada; sessão encerrada com "Entrar novamente". 6.3: no Expo Go o Google fica desativado com "Na versão instalada"; configurado, entra e volta ao Perfil com nome, e-mail e "Conta Google"; cancelar fica na tela sem erro; cinco falhas com mensagem clara e visitante intacto; botão desativado enquanto entra, dois toques = uma tentativa |
| `tests/components/verseItem.test.tsx` | Regressão do Android: número e texto do versículo com a mesma entrelinha (nunca menor que a fonte) |
| `tests/components/components.test.tsx` | Button, SectionHeader, EmptyState, LoadingState, ErrorState, Divider, UpcomingCard |

Os testes de dados e de integração usam `tests/helpers/nodeSqlite.ts`: um adaptador com a API do expo-sqlite sobre o SQLite do Node (D-027). Eles validam SQL, migrações e regras reais, **mas não substituem** a execução do expo-sqlite nativo no aparelho.

Testing Library 14: `render` e `fireEvent` são assíncronos — sempre use `await`.

Não use `waitFor(async () => …consulta ao banco…)`: as chamadas de `act()` se sobrepõem e o renderizador fica inconsistente para os testes seguintes do arquivo. Use `until()` de `tests/helpers/until.ts`. Confirmações (`Alert.alert`) são capturadas e acionadas dentro de `await act(async () => …)`.

O que os testes **não** cobrem: expo-sqlite nativo, folha de compartilhamento real, háptica real, gestos de arraste do BottomSheet, rolagem infinita (o teste usa o botão "Mostrar mais resultados"), renderização real das fontes e leitores de tela reais.

## 8. Roteiro T-FND — fundação no aparelho (Etapa 1)

**Resultado em aparelho real (28/11/2026):** ✅ aprovado pelo responsável pelo produto — 19 itens do checklist de experiência inicial aprovados, no Expo Go em aparelho físico, após a correção D-028. O checklist detalhado de 19 itens foi conduzido pelo responsável e não foi anexado ao repositório; os 11 passos abaixo são o roteiro de referência proposto pela engenharia.

1. `cd app && npm install && npm run start:go`; abrir no Expo Go (Android e, se possível, iOS).
2. A abertura mostra o símbolo V e depois a aba Início, sem erro.
3. Início: data por extenso em português, "Olá!", cartão "Etapa 3" e cartão "Verificação da fundação" com João 3:16 em fonte serifada (Source Serif 4), sem colchetes, e "66 livros · 1.189 capítulos · 31.102 versículos".
4. Tocar nas 5 abas: a aba ativa fica com fundo verde claro e traço mais grosso; a barra flutua acima da área segura (gestos/notch).
5. Diário: ovelha no círculo verde e "Seu diário está em branco".
6. Tocar no avatar: abre Perfil com botão de voltar; tocar em Configurações e voltar; tocar em "Entrar ou criar conta": abre como modal, com "Continuar sem conta" fechando a tela.
7. Ativar o modo avião, fechar e abrir o app: tudo continua funcionando.
8. Aumentar a fonte do sistema ao máximo: textos não se sobrepõem.
9. Leitor de tela (TalkBack/VoiceOver): abas anunciadas como guias, com nome e estado selecionado.
10. Telas: conferir num aparelho pequeno (≈ 5,4") e num grande (≈ 6,7"), em retrato; nada cortado, barra de abas acima da área segura.
11. Primeira abertura sem internet (modo avião desde a instalação): o banco bíblico abre normalmente.

## 9. Roteiro T-BIB — Bíblia no aparelho (Etapa 2)

**Resultado em aparelho real:** ⏳ em andamento.
- 29/11/2026, Android (responsável): leitor com linhas sobrepostas, ilegível (Mateus 27). Causa: entrelinha 12 do número do versículo aplicada ao parágrafo inteiro no Android. Corrigido; teste de regressão em `tests/components/verseItem.test.tsx`.
- 29/11/2026, Android (responsável): correção confirmada — texto legível. Roteiro completo ainda não executado.

Registre aqui data, aparelho, sistema e resultado de cada bloco.

Preparação: `cd app && npm install && npx expo start --go --clear`; abrir no Expo Go. Fazer em Android e, se possível, em iPhone.

**A. Biblioteca e leitor (offline)**
1. Ligar o modo avião antes de abrir o app. Aba Bíblia: aparecem "Antigo/Novo Testamento", a lista de livros com "N capítulos" e "Suas marcações" com "Nenhum ainda" / "Nenhuma ainda".
2. Abrir Gênesis → capítulo 1: texto completo, números dos versículos, nenhum colchete, nenhum título inventado.
3. Rolar até o fim: "Próximo capítulo: Gênesis 2". Ir de Malaquias 4 para "Próximo capítulo: Mateus 1".
4. Abrir Salmo 119 (176 versículos): rolagem fluida até o fim.
5. Apocalipse 22: não existe "Próximo capítulo". Obadias 1 abre direto.
6. Tocar em "João 3 ▾": escolher livro → capítulo → versículo; o leitor vai ao versículo e o destaca por um instante.
7. Aparência (ícone "A"): aumentar até 32 e diminuir até 18; entrelinha Compacto/Padrão/Amplo; Serifada/Sem serifa. Muda na hora.
8. Ler até o meio de João 3, fechar o app pelo multitarefa e reabrir: a aparência continua; na aba Bíblia, "Continuar leitura" mostra "João 3 · Versículo N" e abre na mesma região.
9. "Marcar capítulo como lido": aparece "Capítulo lido"; na grade de capítulos do livro, o capítulo aparece como lido. "Desmarcar" desfaz. Só abrir um capítulo não o marca como lido.

**B. Ações do versículo**
10. Tocar em João 3:16: o versículo fica marcado e o painel aparece embaixo; o texto continua rolável e tocável acima dele. Tocar em 3:17: o trecho 16–17 fica selecionado.
11. Copiar: aviso "Trecho copiado"; colar num app de notas: "“…” — João 3:16–17 (BLIVRE)".
12. Selecionar só 3:16 → Compartilhar: abre a folha nativa com o mesmo formato.
13. Selecionar Gênesis 41:5 → amarelo; sem fechar, tocar em lavanda: a cor muda. Testar as 5 cores: o texto continua legível em todas.
14. No mesmo versículo: Favoritar (ícone discreto aparece), Anotar ("Salvar anotação"; ícone de anotação aparece), Adicionar ao Diário com uma reflexão.
15. Remover grifo: o grifo sai; o favorito, a anotação e o registro do Diário continuam.
16. Editar a anotação e depois "Excluir anotação": pede confirmação; ao confirmar, o ícone some.
17. Bíblia › Favoritos, Grifos e Anotações: cada item mostra a referência e o texto e abre a passagem certa; listas vazias mostram uma mensagem acolhedora, sem exemplos falsos.
18. Aba Diário: o registro mostra referência, data e hora; ao abrir: citação, "Bíblia Livre (BLIVRE), 2018", reflexão e "Abrir na Bíblia".
19. Fechar o app à força e reabrir: grifos, favoritos, anotações, Diário e capítulos lidos continuam.

**C. Busca (offline)**
20. Buscar "Jo 3:16" (abre João 3:16), "Jó" (livro Jó primeiro), "João", "Jonas", "Gênesis 41:5", "genesis 41 5", "Salmos 23" (abre o capítulo), "1 Co 13:4-7".
21. Buscar "Graça" e "Graca": o mesmo total; termos destacados; tocar abre o versículo.
22. Buscar "amor": rolar até o fim carrega mais resultados ("Mostrando 60 de …"); "Mostrar mais resultados" também funciona.
23. Buscar "Gênesis 51" e "João 3:99": a tela explica o que existe. Buscar "xyzwq": "Nada encontrado".
24. Digitar rápido: a busca espera a pausa e não trava o teclado.

**D. Acessibilidade e telas**
25. Fonte do sistema no máximo: leitor, painel de ações, listas e busca sem textos cortados ou sobrepostos.
26. TalkBack/VoiceOver: o versículo é anunciado com número, texto e estado ("grifado em amarelo, favorito, com anotação, selecionado"); cores do grifo anunciadas como opções; "Fechar" nos painéis.
27. "Reduzir movimento" ligado: painéis aparecem sem animação.
28. Tela pequena (≈ 5,4") e grande (≈ 6,7"): painel e botões acima da área segura; nada atrás do notch.

**E. Regressão**
29. As cinco abas abrem; Perfil, Configurações e "Entrar ou criar conta" continuam como na Etapa 1.

Desempenho (T-PERF), anotar se perceber lentidão: troca de capítulo ≤ 150 ms; busca por palavra ≤ 300 ms após a pausa.

## 10. Roteiro T-DEV — Home e devocional no aparelho (Etapa 3)

**Resultado em aparelho real:** ⏳ pendente — ainda não executado. Registre data, aparelho, sistema e resultado de cada bloco.

Preparação: atualizar pelo pacote do histórico, `cd app && npm install && npx expo start --go --clear`. Fazer em Android e, se possível, em iPhone. Ligar o modo avião antes de abrir o app.

**A. Home**
1. Abrir o app: o Início mostra "Bom dia!", "Boa tarde!" ou "Boa noite!" conforme o horário do aparelho (com o primeiro nome, se houver nome no Perfil) e a linha "Reserve alguns minutos com Deus hoje.". Não há data por extenso nem calendário (D-042).
2. (Removido — calendário semanal fora da Home, D-042.)
3. Cartão do devocional: capa, "Devocional de hoje", título, referência, as quatro etapas e "Começar meu momento". A capa ocupa o topo sem distorção.
4. "Sua caminhada": sem leitura anterior, "Comece a ler a Bíblia" abre a aba Bíblia. Depois de ler um capítulo, volta ao Início: "Continuar leitura · Livro N · versículo X" abre no mesmo ponto.
5. "Conheça as jornadas" leva a Explorar (as jornadas chegam na Etapa 4).

**B. Devocional**
6. "Começar meu momento": tela cheia sem a barra de abas; em cima, X e "Palavra · 1 de 4" com a barra de progresso.
7. Palavra: capa, título, versículo entre aspas em fonte serifada e a referência. Conferir o versículo na Bíblia: é o mesmo texto.
8. "Continuar": a troca de etapa é suave (sem animação com "Reduzir movimento" ligado).
9. Leitura: alguns versículos e o aviso de trecho sugerido. Tocar num versículo → favoritar e grifar; "Abrir capítulo completo" mostra o capítulo com o mesmo grifo e favorito; voltar retorna à Leitura.
10. Reflexão: o texto do devocional; escrever algo e "Salvar no Diário" → "Salvo no Diário". Alterar o texto → "Atualizar no Diário". Também dá para continuar sem escrever.
11. Sair pelo X na Reflexão: a Home mostra "Continuar meu momento" e "Próxima etapa: Reflexão"; a linha sob a saudação diz "Seu momento de hoje está em andamento.". Fechar o app à força e reabrir: retoma na Reflexão.
12. Oração: "Um momento de oração pessoal", sem oração pronta. Escrever uma oração e salvar; "Concluir meu momento".
13. Encerramento: "Seu momento de hoje está guardado", sem confetes; "Voltar ao início": o cartão mostra "Rever devocional" e a linha sob a saudação diz "Seu momento de hoje está guardado.".
14. Diário: aparecem a reflexão e a oração, com "Devocional “Título”" e a data; abrir um registro mostra a citação e "Abrir na Bíblia". Não há registros repetidos.
15. "Rever devocional": abre na Palavra; ir até o fim e "Encerrar": continua um único dia concluído.
16. (Removido — sem calendário, dias anteriores não são escolhidos pela Home, D-042.)

**C. Datas**
17. Deixar o app aberto e mudar a data do aparelho para o dia seguinte (ou esperar a meia-noite) e voltar ao app: o cartão passa para o devocional do novo dia.
18. Mudar o fuso horário do aparelho: o "hoje" segue a data local; dias já registrados não mudam de devocional.

**D. Acessibilidade e telas**
19. Fonte do sistema no máximo: Home, cartão, calendário e as quatro etapas sem textos cortados ou sobrepostos.
20. TalkBack/VoiceOver: as etapas com "concluída/atual/a fazer"; o X como "Sair do devocional".
21. Tela pequena (≈ 5,4") e grande (≈ 6,7"): nada atrás do notch ou da barra de gestos.

**E. Regressão**
22. Repetir os blocos A e B do roteiro T-BIB (§9): leitor, ações do versículo e busca continuam iguais.

## 11. Roteiro T-EXP — Explorar no aparelho (Etapa 4)

**Resultado em aparelho real:** ⏳ pendente — ainda não executado. Registre data, aparelho, sistema e resultado de cada bloco.

Preparação: atualizar pelo pacote do histórico, `cd app && npx expo start --go --clear`. Ligar o modo avião antes de abrir.

**A. Explorar**
1. Aba Explorar: "Explorar", texto de introdução, busca, "Seus salvos · Nenhum ainda", quatro categorias com cores diferentes, "Comece por aqui" com capa e as seções Jornadas (3), Estudos bíblicos (2), Planos de leitura (1) e Devocionais.
2. Tocar em cada categoria: a lista abre com o título da categoria; nada cortado a 360 dp.

**B. Jornada**
3. Abrir "Conhecendo Jesus": capa, "Jornada · 7 etapas", descrição, passagens e as 7 etapas.
4. "Começar jornada": abre a Etapa 1 com Marcos 1:14–20 em fonte serifada, "Abrir na Bíblia", "Para refletir".
5. Tocar num versículo, grifar e favoritar; "Abrir na Bíblia" mostra o mesmo grifo; voltar retorna à etapa.
6. Escrever uma resposta e "Salvar no Diário"; "Concluir etapa": vai para a Etapa 2. Voltar à jornada: "1 de 7 etapas concluídas".
7. Início: "Sua jornada" mostra "Conhecendo Jesus", "Etapa 2 de 7 · Jesus acolhe quem precisa", a barra de progresso e "Continuar jornada".
8. Na jornada: "Pausar" → "Retomar"; o progresso continua. "Encerrar": aparece a confirmação explicando que etapas e Diário ficam guardados; confirmar → "Começar de novo"; o Início volta ao convite.
9. Fechar o app à força e reabrir: participação, etapas concluídas e Diário continuam.

**C. Estudo**
10. "Como ler a Bíblia" → Lição 1: passagem (Lucas 10:25–37), "Explicação" separada do texto bíblico e "Para refletir".

**D. Plano**
11. "Bíblia em um ano": progresso "0 de 365 dias", "Começar plano" → Dia 1 (Gênesis 1–3).
12. Tocar em "Gênesis 1" abre o leitor; voltar: continua "0 de 3" (ler não marca). Marcar ✓ em Gênesis 1: "1 de 3".
13. Abrir o Dia 3: aparece "Para marcar estes capítulos, conclua primeiro o dia 1." e não há botões de marcar.
14. Rolar a lista dos 365 dias: fluida, sem travar.

**E. Devocionais, busca e salvos**
15. Devocionais: buscar "graça" e abrir "Crescer na graça"; ir até "Concluir meu momento" → "Leitura guardada". No Início, o devocional de hoje **não** aparece como concluído (salvo se for o mesmo e já estivesse concluído).
16. ~~Busca de Explorar~~ (removida na D-059). Explorar mostra só "Seus salvos", os 4 quadrados e "Comece por aqui"; o botão "Conhecer a jornada" aparece inteiro.
17. Salvar um estudo (marcador no topo) e um devocional; "Seus salvos" lista os dois; remover um. Salvar não inicia o conteúdo.
18. Diário: a reflexão da jornada aparece como "Reflexão · Jornada “Conhecendo Jesus”, etapa 1".

**F. Acessibilidade e telas**
19. Fonte do sistema no máximo: Explorar, detalhe, etapa e dia do plano sem cortes nem sobreposição.
20. TalkBack/VoiceOver: cartões anunciam tipo, título, estado e progresso; marcar capítulo é anunciado como caixa de seleção marcada/desmarcada.
21. Repetir os blocos A e B do T-DEV (§10) e A do T-BIB (§9): sem regressões.

## 12. Roteiro T-JRN — Diário e Caminhada no aparelho (Etapa 5)

**Resultado em aparelho real:** ⏳ pendente — ainda não executado. Registre data, aparelho, sistema e resultado de cada bloco.

Preparação: atualizar pelo pacote do histórico, `cd app && npx expo start --go --clear`. Para os blocos A a F, ligar o modo avião antes de abrir.

**A. Registros antigos (migração v6)**
1. Abrir o Diário: todos os registros feitos antes (versículos da Bíblia, reflexões e orações de devocionais, reflexões de jornadas) aparecem, cada um com a data, sem categoria (D-061).

**B. Diário**
2. Título "Diário", texto de introdução e o botão +. Sem busca nem filtros (D-061).
3. Registros agrupados por dia (Hoje, Ontem, datas), do mais recente ao mais antigo.
4. Os cartões mostram data, título, texto, passagem e origem, sem ícone nem nome de categoria.
5. (Retirado: a busca do Diário saiu na D-061.)

**C. Escrever**
6. Tocar em +: o editor abre com o teclado sem cobrir o campo de texto nem o botão "Salvar registro" (testar com o texto longo e rolando).
7. O editor não mostra categorias. Escrever título e texto, adicionar "João 3:16"; "Salvar registro": o registro aparece no topo do Diário.
8. Adicionar "João 30:1": aparece um aviso e a passagem não entra.
9. Começar um registro novo, escrever algumas linhas e tocar em voltar: aparece a pergunta (manter rascunho / descartar). Escolher manter. Fechar o app à força, reabrir e tocar em +: o rascunho é oferecido e recuperado.
10. Descartar um rascunho pede confirmação.

**D. Registro**
11. Abrir um registro de versículo: citação, edição bíblica, texto pessoal e data. "Abrir … na Bíblia" leva ao versículo no leitor.
12. Editar o texto pessoal (não há categoria para mudar): a citação bíblica não muda. Salvar e voltar: a lista mostra a alteração.
13. Excluir: aparece a confirmação. Depois, no leitor, o grifo, o favorito e a anotação desse versículo continuam lá.
14. Abrir um registro de jornada e um de devocional: a origem aparece e o atalho volta à etapa ou ao devocional.

**E. Caminhada**
15. Primeiro acesso (ou outra identidade): nenhum número inventado, nenhum vermelho, convites discretos.
16. Com atividade: "Sua jornada" mostra a mesma jornada do Início. "Esta semana" (segunda a domingo) bate com o que foi feito; editar um registro não aumenta a contagem.
17. Calendário: o dia de hoje destacado, pontos só nos dias com atividade; trocar de mês e passar de dezembro para janeiro; tocar num dia lista as atividades daquele dia.
18. Leitura da Bíblia: marcar um capítulo como lido no leitor e voltar: o total e o Testamento sobem 1. Marcar de novo o mesmo capítulo não aumenta. "Ver progresso por livro" lista os 66 livros.
19. "Seus conteúdos": jornadas e estudos em andamento, pausados e concluídos; tocar abre o conteúdo no ponto certo.
20. Histórico: mostra só o tipo da atividade e o nome do conteúdo, nunca o texto de uma oração ou reflexão; tocar abre o registro ou o conteúdo; rolar carrega mais.

**F. Persistência e acessibilidade**
21. Fechar o app à força e reabrir: registros, rascunhos e indicadores continuam iguais.
22. Fonte do sistema no máximo: Diário, editor, registro e Caminhada sem cortes nem sobreposição; telas de 360 dp e maiores.
23. TalkBack/VoiceOver: cartões anunciam data, título e origem; dias do calendário anunciam se há atividade.
24. Repetir o bloco A do T-EXP (§11), o bloco A do T-DEV (§10) e o bloco A do T-BIB (§9): sem regressões.

## 13. Segurança do banco remoto (RLS) — Etapa 6.1

`supabase/rls-tests/rls_policies.sql` roda tudo numa transação desfeita no fim:

- **Contas:** duas contas (A e B), sem conta (`anon`) e uma sessão sem identidade.
- **Operações:** SELECT, INSERT, UPDATE e DELETE nas 13 tabelas, incluindo as tentativas indevidas:
  - ler ou alterar linhas de outra conta;
  - incluir em nome de outra conta;
  - trocar dono ou id;
  - upsert com o id de outra conta;
  - ligar uma passagem ao registro de outra conta;
  - escrita com revisão velha;
  - apagar pela API;
  - usar funções privadas.
- **Também verifica:** estrutura (RLS ligada, permissões), limpeza de tombstones e exclusão em cascata da conta.

| Onde | Como | Resultado |
| --- | --- | --- |
| Postgres 16 + imitação do `auth` | `supabase/rls-tests/run-local-postgres.sh` | ✅ 175 verificações (30/11/2026) |
| Projeto `verbum-dev` (desenvolvimento, sem usuários reais) | `npx supabase@3.4.0 db query --remote -f supabase/rls-tests/rls_policies.sql` (SUPABASE_SETUP 1.4) | ✅ 30/11/2026, executado pelo responsável: "RLS: todas as verificações passaram"; Security Advisor: "No issues found" |
| Pilha local do Supabase (Docker) | `npx supabase@3.4.0 start && npx supabase@3.4.0 db reset && npx supabase@3.4.0 db query -f supabase/rls-tests/rls_policies.sql` | opcional |

Conexão do app com o projeto: `npm run check:cloud` (pasta `app/`). Faz só leituras públicas: confere o serviço, a chave e se as 13 tabelas existem e estão fechadas para visitantes. Não grava nada.

Regra: a segurança só é considerada validada no Supabase depois de rodar no projeto (cumprida em 30/11/2026). Repetir a cada migração nova.

## 14. Roteiro T-AUTH — conta e sessão no aparelho (Etapa 6.2)

**Resultado em aparelho real:** ⏳ pendente. Nesta parte não há login real (Google na 6.3, e-mail na 6.4).

Preparação: atualizar pelo pacote do histórico, `cd app && npm install && npx expo start --go --clear`. O `app/.env` precisa estar preenchido para a tela mostrar Google e e-mail.

1. O app abre normalmente no modo avião e com internet; o Início não espera a rede.
2. Aba Perfil: "Visitante · Usando sem conta", botão "Entrar" e "Entrar ou criar conta · Opcional".
3. Entrar:
   - marca em contorno e "VERBUM";
   - "Um momento com Deus" em serifa;
   - os três benefícios;
   - "Continuar com e-mail" esmaecido, com "Em breve", sem fazer nada ao tocar;
   - no Expo Go, "Continuar com Google" também esmaecido: "Em breve" sem `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, ou "Na versão instalada" com ele (o login real é o roteiro T-GOOGLE, §17);
   - "Continuar sem conta" volta ao Perfil;
   - nenhuma menção a Apple.
4. Sem `app/.env` (renomeie o arquivo e reinicie com `--clear`): Google e e-mail somem, aparece "Entrar com uma conta ainda não está disponível nesta versão" e o app funciona igual. Depois, restaure o `.env`.
5. Fonte do sistema no máximo e tela de 360 dp: a tela de entrada rola, sem cortes.
6. TalkBack: os botões anunciam "Continuar com Google, em breve" e o estado desativado.
7. Regressão: o bloco A do T-JRN (§12) e o bloco A do T-EXP (§11).

## 15. Roteiro T-NAV — navegação em 3 abas (D-058)

**Resultado em aparelho real:** ⏳ pendente.

1. A barra mostra Início, Bíblia e Perfil; a aba ativa fica com fundo verde claro; não há avatar no topo.
2. Perfil:
   - cartão com o seu nome e "Entrar";
   - os atalhos Diário, Caminhada e Explorar;
   - Guardados (Favoritos, Grifos, Anotações);
   - Conta e preferências.
3. Tocar em Diário: abre sem a barra de abas, com seta de voltar. O botão + fica no canto inferior, sem sobrepor nada, e o gesto ou botão de voltar do Android retorna ao Perfil.
4. O mesmo com Caminhada e Explorar. Dentro do Explorar, abrir uma jornada e voltar duas vezes até o Perfil.
5. Início → "Sua jornada" ou "Conhecer as jornadas" abre o Explorar. Ao concluir o devocional, "Voltar ao início" volta ao Início.
6. Salvar uma reflexão no devocional e conferir no Diário (Perfil → Diário).
7. Fonte do sistema no máximo e tela de 360 dp: os atalhos do Perfil quebram linha sem cortar.
8. TalkBack: as abas anunciam "Início", "Bíblia" e "Perfil" e o estado selecionado. Os atalhos anunciam o nome e a descrição.

## 16. Roteiro T-MASC — ovelha animada (D-060)

**Resultado em aparelho real:** ⏳ pendente.

1. **Diário vazio** (Perfil → Diário, sem registros): a ovelha escreve no caderno e balança a cabeça, dentro do círculo verde-claro, sem cortes nas orelhas nem no caderno.
2. Tocar na ovelha: ela dá um pulinho e volta à pose. Tocar várias vezes seguidas não trava nem acelera a animação.
3. **Busca sem resultado** (Bíblia → busca, digitar "xyzw"): a ovelha some atrás da Bíblia e volta a espiar.
4. **Salvos vazios** (Explorar → Seus salvos) e **Favoritos, Grifos e Anotações** vazios: a ovelha cochila sobre a Bíblia, respirando, com "zzz" subindo.
5. **Rolagem:** rolar a tela com a ovelha visível continua suave, sem engasgos.
6. **Reduzir movimento:** ligar "Remover animações" (Configurações do Android → Acessibilidade) e voltar ao Diário vazio. A ovelha fica parada, sem pulo ao toque. Desligar e conferir que ela volta a se mexer.
7. **TalkBack:** a ovelha não é anunciada; o foco vai direto ao título do estado vazio.
8. **Tema do sistema escuro** (se exposto, D-010): o círculo usa o fundo escuro da ovelha e o desenho continua legível.

## 17. Roteiro T-GOOGLE — entrar com Google no Android (Etapa 6.3)

**Resultado em aparelho real (02/12/2026, build `development`, conta do responsável):** ✅ passos 1–10 e 13 — entrar, cancelar, isolamento visitante × conta, restaurar ao reabrir, sair, nova seleção de conta, falha sem internet e uso do app já aberto em modo avião; conta conferida em *Authentication → Users* com provider `google`. ⏳ Pendentes: 11–12 (segunda conta), toque duplo (3), 14–18 e o bloco F.

> **Limitação do build de desenvolvimento:** ele baixa o código do PC a cada abertura. Com o modo avião, não abre ("Failed to connect to …:8081"). Por isso o passo 9 (reabrir sem internet) só vale no APK `preview`, no bloco F; no `development`, ligue o modo avião com o app já aberto.

Preparação (`docs/SUPABASE_SETUP.md`, Parte 3):

- build `development` instalado;
- `app/.env` com o Client ID Web;
- provider Google ligado no Supabase;
- conta de teste cadastrada na tela de consentimento;
- `npm run start:dev`.

Use duas contas Google, A e B, ambas usuárias de teste.

**A. Antes de entrar (visitante)**

1. Como visitante, crie um registro no Diário ("teste visitante") e grife um versículo.
2. Perfil → Entrar: "Continuar com Google" ativo, sem "Em breve"; e-mail continua "Em breve".

**B. Entrar**

3. Tocar em "Continuar com Google": abre a seleção de conta do Android. Tocar duas vezes rápido não abre duas seleções.
4. **Cancelar:** fechar a seleção (voltar). A tela de entrada continua, sem mensagem de erro, ainda como visitante.
5. **Entrar com A:** volta ao Perfil com o nome da conta Google, o e-mail e "Conta Google".
6. **Isolamento:** o Diário e os grifos da conta A estão vazios. O "teste visitante" **não** aparece, nem foi enviado ao servidor.
   - Conferir no painel: *Table Editor* → `journal_entries` sem linhas da conta A.
   - A conta aparece em *Authentication* → *Users* com provider `google`.
7. Criar um registro como A ("teste conta A").

**C. Sessão**

8. **Restaurar:** fechar o app (remover dos recentes) e abrir de novo. Continua conectado como A, com "teste conta A".
9. **Sem internet:** ligar o modo avião e reabrir o app. Continua como A, tudo funciona no aparelho e não aparece erro alarmante. Desligar o modo avião.
10. **Sair:** Perfil → Sair da conta → confirmar.
    - Volta a visitante, com "teste visitante" e o grifo de volta.
    - "teste conta A" não aparece para o visitante.
11. **Entrar de novo:** Continuar com Google mostra de novo a seleção de conta. Escolher B: a conta B não vê nada de A nem do visitante.
12. **Sair e entrar com A:** "teste conta A" continua no aparelho.

**D. Falhas**

13. **Sem internet:** com o modo avião ligado, tocar em "Continuar com Google". Aparece "Sem conexão com a internet…" e o app continua como visitante.
14. **Conta fora da lista de teste** (se houver uma terceira): a seleção não conclui ou aparece mensagem de falha; nada muda no aparelho.
15. **Configuração errada** (opcional): no Supabase, tirar temporariamente o Client ID Web da lista e tentar entrar. Aparece "Não foi possível confirmar sua conta Google". Restaurar a lista.

**E. Privacidade e acessibilidade**

16. **Permissões:** Configurações do Android → Apps → VERBUM → Permissões. Nenhuma permissão nova de contatos, contas ou armazenamento por causa do Google.
17. **TalkBack:**
    - o botão anuncia "Continuar com Google";
    - enquanto entra, "Continuar com Google, entrando…" e o estado desativado;
    - mensagens de erro são lidas automaticamente.
18. **Regressão:** abrir a Bíblia, um devocional e o Diário como visitante e como conta A, sem internet.

**F. APK preview (depois de A–E)**

19. Instalar o APK do perfil `preview` (Parte 3.9) e repetir os passos 3, 5, 8 e 10 sem o PC ligado.
