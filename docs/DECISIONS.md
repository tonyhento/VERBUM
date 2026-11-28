# VERBUM — Registro de decisões

Formato: **ID · título · status · data**. Status possíveis: `Aprovada`, `Proposta` (aguardando aprovação), `Rejeitada`, `Substituída`.

## Decisões aprovadas

Origem: contexto oficial do projeto (28/11/2026) e briefing do protótipo.

| ID | Decisão | Data |
| --- | --- | --- |
| A-01 | App mobile Android e iOS em React Native + Expo + TypeScript | 28/11/2026 |
| A-02 | Gratuito, sem anúncios, Bíblia gratuita para sempre, cadastro opcional, modo visitante completo | 28/11/2026 |
| A-03 | Abordagem protestante interdenominacional; cânon de 66 livros | 28/11/2026 |
| A-04 | Navegação principal: Início, Bíblia, Explorar, Diário, Caminhada; perfil contextual | 28/11/2026 |
| A-05 | Identidade Native Editorial / Sacred Editorial; tema claro prioritário; escuro opcional; verde floresta; logo V; ovelha discreta | 28/11/2026 |
| A-06 | Devocional em 4 etapas: Palavra, Leitura, Reflexão, Oração | 28/11/2026 |
| A-07 | Local primeiro; sincronização apenas para usuários autenticados | 28/11/2026 |
| A-08 | Supabase (Auth, PostgreSQL, RLS) como backend candidato; ainda não configurado | 28/11/2026 |
| A-09 | Créditos e licenças somente no Perfil | 28/11/2026 |
| A-10 | Escopo excluído da 1.0 conforme PRODUCT_REQUIREMENTS.md | 28/11/2026 |
| A-11 | Preservar visual, fluxos e imagens aprovados do protótipo; o protótipo não impõe arquitetura | 28/11/2026 |
| A-12 | Exibir colchetes editoriais da Bíblia Livre como texto normal (sem os colchetes) | Briefing do protótipo |
| A-13 | Plano "Bíblia em um ano": 1.189 capítulos em 365 dias, avanço só com o dia completo, marcação só no dia atual | Briefing do protótipo |
| A-14 | Devocionais em ciclo, com capa alternando na virada do dia editorial | Briefing do protótipo |

## Decisões detalhadas

### D-001 · Detalhes da stack · Aprovada parcialmente · 28/11/2026
**Aprovado (Etapa 1):** React Native, Expo, TypeScript `strict`, Expo Router, Expo SQLite, Zustand, Lucide React Native, Expo Font e Source Serif 4.
**Adotado na Etapa 1:** Jest + React Native Testing Library. **Ainda proposta:** Maestro para E2E, ausência de ORM e de bibliotecas de cache de dados na 1.0.

### D-002 · Dois bancos SQLite · Proposta (implementação inicial na Etapa 1)
`bible-blivre-2018.db` (somente leitura, empacotado, com FTS5) e `user.db` (migrações). Atualizar a Bíblia nunca toca os dados do usuário. A Etapa 1 cria o banco bíblico e a abertura do banco do usuário; a estrutura pode ser revista antes da Etapa 2.

### D-003 · Fonte oficial do texto bíblico · Proposta
Gerar o banco a partir do arquivo oficial da Bíblia Livre publicado no eBible.org (USFM, edição de fevereiro de 2018) + arquivo de errata versionado do VERBUM, com checksum. Até obter o arquivo oficial, o banco é gerado a partir de `prototype/dist/bible.js`. O ambiente de desenvolvimento usado até aqui não acessa o eBible pela rede (acesso bloqueado); o download deve ser feito manualmente.

### D-004 · Conta própria por e-mail com código · **Aprovada** · 28/11/2026
Criar conta e entrar por e-mail com código temporário de 6 dígitos (OTP), sem senha. Implementação na etapa de autenticação.

### D-005 · Entrar com Apple no iOS · **Aprovada** · 28/11/2026
Opções de acesso: Apple (somente iOS), Google, e-mail com código e modo visitante. Atende à diretriz 4.8 da App Store. Implementação na etapa de autenticação.

### D-006 · Navegação principal · **Aprovada** · 28/11/2026
Abas: Início, Bíblia, Explorar, Diário e Caminhada. A aba Devocional do protótipo deixa de existir; o devocional é acessado pela tela Início.

### D-007 · Sincronização granular por entidade · **Aprovada** · 28/11/2026
Uma tabela por entidade, com tratamento de conflitos, exclusões lógicas, idempotência (reenvio seguro do mesmo registro) e isolamento entre contas (RLS no servidor e `owner_id` no aparelho). Detalhes em ARCHITECTURE.md §6. Implementação na etapa de sincronização.

### D-008 · Conflito de edição no diário · Proposta
Se o mesmo registro for editado em dois aparelhos antes de sincronizar, manter a versão do servidor e salvar a local como "cópia em conflito". Nenhum texto se perde. (A D-007 aprovou o tratamento de conflitos; a regra específica do diário continua proposta.)

### D-009 · Tipografia · **Aprovada** · 28/11/2026
Source Serif 4 para o texto bíblico e títulos editoriais selecionados; fonte nativa do sistema (SF Pro no iOS, Roboto no Android) para a interface.

### D-010 · Paleta do tema escuro · Proposta
Valores em DESIGN_SYSTEM.md §2, já centralizados nos tokens, a validar com teste de contraste e revisão visual em aparelho.

### D-011 · Cores de grifo · Proposta
1.0 com uma cor (amarelo, como no protótipo). Múltiplas cores ficam para 1.x, salvo pedido.

### D-012 · Data do devocional · **Aprovada** · 28/11/2026
O devocional usa a data local do aparelho (vira à meia-noite de cada pessoa). O ciclo continua ancorado em 26/11/2026. Substitui o fuso fixo `America/Cuiaba` do protótipo.

### D-013 · Ícones · **Aprovada** · 28/11/2026
Lucide React Native como biblioteca principal de ícones, condicionada à compatibilidade com o Expo escolhido (ver D-021 para a verificação).

### D-014 · Anotação × registro do diário · Proposta
"Adicionar anotação" cria uma nota curta presa ao versículo, visível no leitor por um ícone discreto. "Adicionar ao diário" cria um registro de reflexão/oração com citação do versículo. São entidades separadas.

### D-015 · Dados do protótipo web · Proposta
Os dados no `localStorage` do protótipo não migram para o app. Confirmar se o protótipo teve usuários reais; se teve, avaliar exportação/importação por arquivo.

### D-016 · Analytics e relatórios de erro · Proposta
1.0 sem analytics de comportamento. Opcional: relatórios de falha sem conteúdo pessoal. Exige menção na política de privacidade.

### D-017 · Exportar meus dados · Proposta (alteração de escopo)
Exportar o diário e anotações em arquivo a partir do Perfil, atendendo à portabilidade da LGPD.

### D-018 · Errata do texto bíblico · **Aprovada provisoriamente** · 28/11/2026
Preservar as correções existentes no protótipo (413 correções pontuais em 394 versículos, padronização de espaços em 1.171 versículos — 1.537 versículos alterados — mais a correção anterior de Apocalipse 6:1), mantendo o texto original e o histórico das alterações disponíveis para auditoria.
**Situação real:** o `bible.js` do protótipo já contém o texto corrigido; o texto original completo não está no projeto. A errata documentada (antes/depois das 413 correções) foi convertida em arquivo estruturado e auditável (`app/scripts/data/errata-blivre-2018.json`). As 1.171 padronizações de espaçamento não têm registro individual "antes", e o texto original só poderá ser reconstituído com o arquivo oficial do eBible (D-003). Decisão definitiva fica para depois dessa conferência.

### D-019 · Texto de crédito da Bíblia Livre · **Pendente**
Mantida pendente até confirmar a licença aplicável à edição usada (divergência CC BY 3.0 BR × 4.0 em CONTENT_AND_LICENSING.md §1.3). Nenhuma tela de créditos definitiva deve ser publicada antes disso.

### D-020 · Conteúdo devocional e orações · **Pendente**
As orações serão produzidas e revisadas em uma etapa editorial específica. Nenhuma oração de conteúdo deve ser escrita ou exibida como definitiva antes disso.

### D-021 · Expo SDK 58 · **Registrada (técnica)** · 28/11/2026
SDK 58 (React Native 0.88, React 19.3) é a versão estável mais recente, e o Expo Go das lojas passou a abrir apenas projetos SDK 58. Requisito de Node.js: `^22.13.0`, `^24.3.0` ou `>=26`. Lucide React Native (peer `react-native-svg` 12–15) é compatível: `react-native-svg` está incluso no Expo Go.

### D-022 · Source Serif 4 por pacote `@expo-google-fonts/source-serif-4` · **Registrada (técnica)** · 28/11/2026
A fonte é distribuída sob a SIL Open Font License 1.1. O pacote entrega os arquivos TTF prontos para `expo-font`; somente os pesos usados (400, 400 itálico, 600, 700) são carregados.

### D-023 · Barra de abas própria em JavaScript · **Registrada (técnica)** · 28/11/2026
A barra usa o navegador `Tabs` do Expo Router com um `tabBar` próprio que reproduz a pílula flutuante do protótipo (borda, sombra suave, item ativo em verde claro). As abas nativas (`NativeTabs`) dariam a aparência do sistema, mas não preservariam o padrão visual aprovado (A-11).

### D-024 · BottomSheet adiado para a Etapa 2 · **Registrada (técnica)** · 28/11/2026
Nenhuma tela da Etapa 1 precisa de folha inferior. Ela será criada junto com as ações do versículo (Etapa 2), quando também se decide a dependência de animação (Reanimated/Gesture Handler, já mapeados pelo SDK 58). Evita instalar dependências sem uso.

### D-025 · Isolamento local por identidade · **Registrada (técnica)** · 28/11/2026
O banco do usuário tem `owners` (visitante `guest` sempre presente; contas futuras pelo UUID) e `owner_settings` por identidade. `settings` guarda só o que é do aparelho (tema, identidade ativa). Toda tabela de dados pessoais futura terá `owner_id`. Implementa a parte local da D-007; a parte de servidor (RLS) entra com o Supabase.

### D-026 · Abreviação "Jn" = Jonas · **Registrada (técnica)** · 28/11/2026
Segue a abreviação brasileira usual: "Jn" é Jonas e "Jo" é João; "Jó" (com acento) ou "job" é Jó. A versão anterior do `books.json` atribuía "jn" a João; corrigido.

### D-027 · Testes com SQLite real · **Registrada (técnica)** · 28/11/2026
Repositórios, migrações e a inicialização do app são testados contra arquivos SQLite reais por meio de um adaptador (`tests/helpers/nodeSqlite.ts`) que imita a API do expo-sqlite sobre o SQLite do Node. Não substitui o teste no aparelho.

### D-028 · Abas como âncora da pilha raiz · **Registrada (correção)** · 28/11/2026
O Expo Go abre o app por `exp://IP:8081`, sem caminho. Sem âncora, o Expo Router resolvia esse endereço para `(auth)/entrar`, e "Continuar sem conta" gerava `GO_BACK` sem tela anterior (erro relatado no primeiro teste no aparelho). Correção: `unstable_settings = { anchor: '(tabs)' }` no layout raiz, para que as abas fiquem sempre na base da pilha, e "Continuar sem conta" volta se puder; senão, vai para o Início. Coberto por testes de integração.

## Rejeitadas / substituídas

Nenhuma até o momento.
