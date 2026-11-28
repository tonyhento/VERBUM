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
| Ponta a ponta | Maestro | Fluxos críticos em emulador Android e simulador iOS |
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
1. Em modo avião, abrir Gênesis 1, Salmo 119 e Apocalipse 22.
2. Buscar "Jo 3:16", "Sl 23", "graça"; abrir resultados.
3. Selecionar Gênesis 41:5 → grifar → sair e voltar: grifo mantido.
4. No mesmo versículo, "Adicionar ao diário" → registro com referência, texto e reflexão; o grifo continua.
5. Copiar e compartilhar: texto inclui referência e "(BLIVRE)".
6. Ajustar fonte até o mínimo e o máximo; fechar o app; reabrir em "Continuar leitura" na mesma posição.

### T-DEV — Devocional
1. Iniciar, sair na etapa Reflexão, voltar pela Home: retoma em Reflexão.
2. Concluir: Home, calendário semanal e Caminhada refletem a conclusão.
3. Alterar a data do aparelho para o dia seguinte: novo devocional e nova capa.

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

Mínimo: 1 Android intermediário real, 1 iPhone real (ou simulador até haver conta Apple), tela pequena (≈ 5,4") e grande (≈ 6,7"), tablet opcional.

## 6. Comandos (pasta `app/`)

```
npm run verify      # typecheck (app + testes) + lint + testes
npm run typecheck
npm run lint
npm test
npm run doctor      # expo-doctor, precisa de internet
```

E2E (Maestro) ainda não configurado: entra quando houver fluxos navegáveis (Etapa 2).

## 7. Suítes existentes (Etapa 1) — 97 testes em 16 suítes

| Arquivo | Cobre |
| --- | --- |
| `tests/integration/app.test.tsx` | App inteiro com rotas reais e bancos SQLite reais: inicialização, versículo lido do banco, 5 abas com rótulo, ícone e seleção, navegação entre as abas, Perfil → Configurações, rota de entrada, erro de inicialização com nova tentativa |
| `tests/data/bibleDatabase.test.ts` | T-CON-01/04: contagens, SHA-256 = manifesto, ordem dos livros, sequência de versículos, versículos de controle, FTS5, errata |
| `tests/data/bibleRepository.test.ts` | Repositório real: metadados, livros, aliases (Jó × João, Jn = Jonas), capítulos, versículo, busca com e sem acento, entradas inválidas |
| `tests/data/openDatabases.test.ts` | Abertura no app: cópia do banco empacotado, somente leitura, recópia ao mudar de versão, banco do usuário separado e migrado |
| `tests/data/userDatabase.test.ts` | Migrações (criação, idempotência, v1 → v2), isolamento por identidade, persistência após reabrir, rollback em falha |
| `tests/data/validationReport.test.ts` | Relatório de validação: coerente com o banco, todas as verificações aprovadas, hash da fonte, pendências registradas |
| `tests/unit/books.test.ts` · `reference.test.ts` · `legacy.test.ts` | Livros, referências canônicas, compatibilidade com identificadores do protótipo |
| `tests/unit/search.test.ts` | Montagem segura da consulta FTS |
| `tests/unit/verseText.test.ts` | Remoção de colchetes editoriais |
| `tests/unit/editorialDate.test.ts` | Data local (D-012) e ciclo |
| `tests/unit/theme.test.ts` · `fonts.test.ts` | Contraste AA, cores institucionais, fontes e limites do leitor |
| `tests/unit/preferencesStore.test.ts` | Preferências espelham o SQLite, com aparelho e identidade separados |
| `tests/components/components.test.tsx` | Button, SectionHeader, EmptyState, LoadingState, ErrorState, Divider, UpcomingCard |

Os testes de dados e de integração usam `tests/helpers/nodeSqlite.ts`: um adaptador com a API do expo-sqlite sobre o SQLite do Node (D-027). Eles validam SQL, migrações e regras reais, **mas não substituem** a execução do expo-sqlite nativo no aparelho.

Testing Library 14: `render` e `fireEvent` são assíncronos — sempre use `await`.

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
