# VERBUM — Estratégia de testes

Nenhuma funcionalidade é marcada como `Implementado` sem a evidência descrita aqui.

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

## 6. Comandos (a criar na Etapa 1)

```
npm run typecheck
npm run lint
npm test
npm run test:e2e
```
