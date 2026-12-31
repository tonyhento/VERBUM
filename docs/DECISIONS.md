# VERBUM — Registro de decisões

Formato: **ID · título · status · data**. Status possíveis: `Aprovada`, `Proposta` (aguardando aprovação), `Rejeitada`, `Substituída`.

## Decisões aprovadas

Origem: contexto oficial do projeto (28/11/2026) e briefing do protótipo.

| ID | Decisão | Data |
| --- | --- | --- |
| A-01 | App mobile em React Native + Expo + TypeScript. **Distribuído como app web instalável (PWA) no Android, iPhone e computador** (D-075, 31/12/2026) | 28/11/2026 |
| A-02 | Gratuito, sem anúncios, Bíblia gratuita para sempre, cadastro opcional, modo visitante completo | 28/11/2026 |
| A-03 | Abordagem protestante interdenominacional; cânon de 66 livros | 28/11/2026 |
| A-04 | Navegação principal: ~~Início, Bíblia, Explorar, Diário, Caminhada; perfil contextual~~ → **Início, Bíblia, Perfil** (D-058, 30/11/2026) | 28/11/2026 |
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

### D-005 · Opções de acesso · **Aprovada; atualizada em 30/11/2026** · 28/11/2026
Opções de acesso da v1.0: **Google, e-mail com código e modo visitante**. O login com Apple saiu do escopo da v1.0 junto com o iOS (D-053): nenhuma biblioteca, certificado, credencial ou serviço da Apple é configurado. *Texto original (28/11/2026): Apple (somente iOS), Google, e-mail com código e modo visitante, atendendo à diretriz 4.8 da App Store.* Se o iOS voltar ao escopo, o login com Apple volta a ser obrigatório ao lado do Google (diretriz 4.8).

### D-006 · Navegação principal · **Substituída por D-058** (30/11/2026) · 28/11/2026
Abas: Início, Bíblia, Explorar, Diário e Caminhada. A aba Devocional do protótipo deixa de existir; o devocional é acessado pela tela Início.

### D-007 · Sincronização granular por entidade · **Aprovada** · 28/11/2026
Uma tabela por entidade, com tratamento de conflitos, exclusões lógicas, idempotência (reenvio seguro do mesmo registro) e isolamento entre contas (RLS no servidor e `owner_id` no aparelho). Detalhes em ARCHITECTURE.md §6. Implementação na etapa de sincronização.

### D-008 · Conflito de edição no diário · Proposta
Se o mesmo registro for editado em dois aparelhos antes de sincronizar, manter a versão do servidor e salvar a local como "cópia em conflito". Nenhum texto se perde. (A D-007 aprovou o tratamento de conflitos; a regra específica do diário continua proposta.)

### D-009 · Tipografia · **Aprovada** · 28/11/2026
Source Serif 4 para o texto bíblico e títulos editoriais selecionados; fonte nativa do sistema (SF Pro no iOS, Roboto no Android) para a interface.

### D-010 · Paleta do tema escuro · **Aprovada (responsável pelo produto)** · 12/12/2026
Aprovada no briefing das configurações: fundo grafite sem preto absoluto, cartões em cinza-escuro, texto em branco suave e verde como destaque. Valores em DESIGN_SYSTEM.md §2, com contraste AA verificado por teste. O claro continua o padrão; a revisão visual em aparelho segue pendente.

### D-011 · Cores de grifo · **Substituída por D-031**
Proposta original: uma cor. O briefing da Etapa 2 pediu cinco cores.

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

### D-019 · Texto de crédito da Bíblia Livre · **Resolvida em 31/12/2026**
Crédito publicado: autores, edição (fev. 2018), fonte, CC BY 3.0 BR (indicada na página de licença do eBible) e aviso de que o VERBUM fez correções. As duas versões da licença exigem atribuição, então o crédito não pode ser removido. Registro anterior: mantida pendente até confirmar a licença aplicável à edição usada (divergência CC BY 3.0 BR × 4.0 em CONTENT_AND_LICENSING.md §1.3). Nenhuma tela de créditos definitiva deve ser publicada antes disso.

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

## Decisões da Etapa 2 (registradas antes da implementação)

### D-029 · BottomSheet próprio, sem bibliotecas de gesto · **Registrada (técnica)** · 28/11/2026
Implementado com `Modal`, `Animated` e `PanResponder` do próprio React Native: funciona no Expo Go, não adiciona dependências e oferece animação de entrada/saída, fechamento por arraste para baixo, toque no fundo, botão voltar do Android, `KeyboardAvoidingView` para campos de texto, `accessibilityViewIsModal` e respeito a "Reduzir movimento". Também tem um modo **ancorado não modal** (sem fundo escurecido), usado nas ações do versículo para que o leitor continue tocável. `@gorhom/bottom-sheet` não faz parte do mapa do SDK 58 e exigiria Reanimated e Gesture Handler.
**Revisitar se:** o arraste ficar pouco fluido em aparelhos modestos (aí avaliar Reanimated, que já está no mapa do SDK).

### D-030 · Seleção de versículos consecutivos · **Registrada (técnica)** · 28/11/2026
Tocar num versículo o seleciona e abre o painel de ações. Tocar em outro versículo do mesmo capítulo estende a seleção até ele (sempre um intervalo contínuo); tocar numa ponta já selecionada encolhe o intervalo; tocar no único selecionado limpa a seleção.
Modelo de dados: **grifo e favorito continuam por versículo** (aplicar a um intervalo grava uma linha por versículo, cada uma removível sozinha); **anotação e registro do Diário guardam o intervalo** (`verse_start`, `verse_end`); copiar e compartilhar levam o trecho com a referência do intervalo. Assim as ações individuais não mudam de comportamento.
**Complemento (2.3):** depois de grifar, a seleção continua aberta para permitir trocar a cor com um toque; as demais ações (remover grifo, favoritar, copiar, compartilhar, salvar anotação, adicionar ao Diário) encerram a seleção, porque a tarefa terminou.

### D-031 · Cinco cores de grifo · **Aprovada (briefing da Etapa 2)** · 28/11/2026
Amarelo (cor do protótipo), verde, azul, rosa e lavanda, em tons suaves derivados da paleta. Todas com contraste AA ≥ 4,5:1 com o texto principal, verificado por teste. O tema escuro (D-010) tem variantes propostas, não expostas.

### D-032 · Banco do usuário v3: dados da Bíblia · **Registrada (técnica)** · 28/11/2026
Migração 3, só aditiva: `highlights`, `favorites`, `verse_notes`, `journal_entries`, `journal_entry_refs`, `reading_position`, `chapter_visits` e `chapter_completions`. Toda linha tem `owner_id` (identidade) e `translation_id` (edição: `BLIVRE-2018`). Linhas sincronizáveis têm `id` UUID v7, `created_at`, `updated_at`, `deleted_at` (exclusão lógica) e `sync_state`, já no formato da D-007. Remover um grifo marca só aquela linha como excluída; favoritos, anotações e Diário não são tocados.
Histórico de leitura: `chapter_visits` agrega por capítulo (primeira e última abertura, número de aberturas), sem crescer sem limite. Capítulo **aberto** ≠ capítulo **concluído**: só `chapter_completions` conta como lido, e só por ação explícita.

### D-033 · Identificadores UUID v7 com `expo-crypto` · **Registrada (técnica)** · 28/11/2026
IDs gerados no aparelho, ordenáveis por tempo e com bytes aleatórios seguros (`expo-crypto`, presente no Expo Go). Base da idempotência da sincronização futura.

### D-034 · Leitor em tela cheia na pilha raiz · **Registrada (UX)** · 28/11/2026
O leitor abre sobre as abas (sem a barra inferior) para reduzir distrações, com cabeçalho próprio (voltar, referência que abre o seletor, aparência). Ao voltar, retorna à aba Bíblia. Biblioteca, busca e listas pessoais também ficam na pilha raiz.

### D-035 · Busca: referência × texto · **Registrada (técnica)** · 28/11/2026
A consulta é primeiro interpretada como referência (livro, livro + capítulo, livro + capítulo + versículo ou intervalo; aceita `Jo 3:16`, `joão 3 16`, `Gn 41.5`, `1 Co 13:4-7`). Se for referência, o resultado principal leva direto à passagem e não há busca textual. Se não, aparecem os livros cujo nome começa pelo termo e os versículos do índice FTS5, paginados (30 por vez), com destaque dos termos e espera de 300 ms durante a digitação. Ambiguidades seguem a D-026: `Jó` → Jó, `Jo` → João, `Jn`/`Jonas` → Jonas.
**Complemento (2.4):** palavras sem aspas são combinadas com E, em qualquer ordem e por prefixo; um trecho entre aspas (`"Deus amou ao mundo"`) busca a frase exata. Referência impossível não vira busca textual: a tela diz o que existe ("Gênesis tem 50 capítulos"; "João 3 tem 36 versículos") e oferece o livro ou o capítulo. Além da rolagem, o rodapé mostra "Mostrando N de M" e o botão "Mostrar mais resultados", útil para leitores de tela. A ordem dos resultados é a canônica (Gênesis → Apocalipse), sem ranqueamento.

### D-036 · Aparência da leitura · **Registrada (UX)** · 28/11/2026
Ajustes: tamanho (18–32, passo 2), entrelinha (compacta 1,5 · padrão 1,7 · ampla 1,9) e fonte (Source Serif 4 ou fonte do sistema). Salvos por identidade e aplicados na hora. Tema escuro fica fora (D-010 pendente).

### D-037 · Dependências da Etapa 2 · **Registrada (técnica)** · 28/11/2026
`expo-clipboard` (copiar; o React Native não tem mais área de transferência), `expo-crypto` (D-033) e `expo-haptics` (resposta tátil discreta ao selecionar, grifar e salvar). As três estão no mapa do SDK 58 e no Expo Go. Compartilhar usa o `Share` nativo do React Native, sem dependência.

### D-038 · Conteúdo dos devocionais: usar só o que existe · **Aprovada (responsável)** · 29/11/2026
Os 30 devocionais do protótipo têm título, um versículo (livro, capítulo, versículo) e um parágrafo de reflexão (adaptações curtas de *Morning and Evening*, de Spurgeon; fonte CCEL citada no arquivo). Na Etapa 3 não se escreve conteúdo espiritual novo: campos ausentes (introdução, tema, referências complementares, pergunta de reflexão, oração, duração) ficam vazios e marcados com status de revisão pendente. A etapa Oração mostra apenas um convite neutro à oração pessoal, sem texto de oração (respeita a D-020). O texto bíblico vem sempre do SQLite, nunca dos arquivos editoriais.

### D-039 · Trecho da etapa Leitura · **Aprovada (responsável), provisória** · 29/11/2026
A etapa Leitura mostra o versículo central com alguns versículos vizinhos do mesmo capítulo, lidos do SQLite, marcados como trecho provisório até a curadoria editorial definir cada passagem, além de "Abrir capítulo". O intervalo exato fica registrado nos dados de cada devocional para poder ser substituído sem mudar código.

### D-040 · Sessões do devocional e Diário idempotente · **Registrada (técnica)** · 29/11/2026
Banco do usuário v4 (só aditiva): `devotional_sessions`, uma linha por identidade e data editorial (`UNIQUE (owner_id, editorial_date)`), com o devocional e a versão do conteúdo daquele dia, a etapa atual, a etapa mais avançada (só cresce), início e conclusão (`completed_at`, gravada uma vez e nunca desfeita). Não iniciado = sem linha; em andamento = linha sem conclusão; concluído = com conclusão. Revisitar um dia concluído muda apenas a etapa atual. O histórico de conclusões (base da Caminhada) é a lista de sessões concluídas. `journal_entries` ganha `source_ref` (`<devocional>@<data>`) com índice único parcial por identidade, origem, `source_ref` e tipo: há no máximo uma reflexão e uma oração por devocional e data; salvar de novo atualiza o texto.

### D-041 · Datas, fuso horário e capas dos devocionais · **Registrada (técnica)** · 29/11/2026
A data editorial é a data local do aparelho (D-012), lida no momento do uso. O devocional de uma data é `ciclo[(dias desde 26/11/2026) mod 30]`, sem estado salvo, então reiniciar o app nunca muda o conteúdo de um dia. Mudar o fuso ou a data do aparelho muda o "hoje" na hora; sessões já gravadas continuam presas à data em que foram abertas e mantêm o devocional e a versão do conteúdo registrados nelas. Dias futuros não podem ser abertos nem concluídos. Capas: cada devocional tem uma capa fixa nos dados (escolhida pelo tema do título), entre as 4 imagens aprovadas; nenhuma capa se repete em dias seguidos, inclusive na volta do 30 para o 1. O protótipo trocava a capa pela data, o que mudava a imagem do mesmo devocional a cada ciclo.

### D-042 · Home sem data e sem calendário semanal · **Aprovada (responsável)** · 29/11/2026
A pedido do responsável pelo produto (revisão visual da Etapa 3.7), a Home deixa de mostrar a data por extenso e o calendário semanal. Ficam a saudação, a linha complementar, o devocional de hoje, "Continue lendo" e "Sua jornada". Consequência: rever devocionais de dias anteriores deixa de ter acesso pela Home (o fluxo `/devocional/[data]` e o histórico continuam funcionando). O componente `WeekCalendar` e as regras de semana foram mantidos para uso futuro (ex.: Caminhada), sem uso na Home.

### D-043 · Catálogo de Explorar versionado · **Registrada (técnica)** · 29/11/2026
`scripts/build-explore.mjs` gera `src/content/explore.json` (3 jornadas e 2 estudos) e `src/content/plan-biblia-em-um-ano.json` a partir de `prototype/dist/app.js`, sem alterar títulos, descrições, lições, perguntas nem orientações, com SHA-256 da origem, `contentVersion`, `editorialVersion` e `review` (status e campos pendentes). Texto bíblico não é copiado: cada etapa guarda só a referência, conferida no banco. Objetivo, tema, introdução, oração e duração não existem no protótipo e ficam `null` (nada é inventado). As capas reutilizam as 4 imagens já aprovadas; o protótipo não tinha imagens para jornadas e estudos. Relatório: `scripts/reports/explore-content-report.md`.

### D-044 · Participação em conteúdos e jornada principal · **Registrada (técnica)** · 29/11/2026
Banco do usuário v5 (só aditiva): `content_enrollments` (uma linha por identidade e conteúdo: ativa, pausada, concluída ou encerrada; etapa atual; datas), `content_step_completions` (conclusão explícita por etapa; desfazer marca `deleted_at`), `saved_content` (salvos, diferentes dos favoritos de versículos) e `activity_log` (histórico de início, pausa, retomada, etapas, conclusão e encerramento). Várias jornadas, estudos e planos podem estar ativos ao mesmo tempo; **uma jornada é a principal** (índice único parcial): a primeira jornada iniciada vira principal; ao concluir ou encerrar a principal, a jornada ativa mais recente assume; o usuário pode escolher outra. Abrir uma etapa só muda a etapa atual; concluir é sempre explícito; o conteúdo fica concluído quando todas as etapas estão concluídas. Pausar não perde nada; encerrar sai da participação, mas mantém etapas concluídas e registros do Diário; iniciar de novo reativa a mesma linha. Não há prazos, atrasos nem espera de 24 horas.

### D-045 · Plano Bíblia em um ano · **Registrada (técnica)** · 29/11/2026
365 dias com a regra do protótipo (1.189 capítulos em ordem canônica, 3 ou 4 por dia), validada por script e teste. Cada capítulo é uma etapa (`GEN.1`), marcada explicitamente na tela do dia; abrir o capítulo no leitor não conta como leitura do plano, e "Marcar capítulo como lido" do leitor (Etapa 2) continua separado. O dia atual é o primeiro dia com capítulos pendentes; o usuário marca leituras do dia atual e dos anteriores e pode consultar os seguintes. O plano não tem datas: ausência não gera atraso nem perda de progresso.

### D-046 · Catálogo de devocionais · **Registrada (técnica)** · 29/11/2026
A leitura de um devocional pelo catálogo usa o mesmo fluxo de quatro etapas (sem segundo motor), mas registra o progresso como participação de tipo `devotional` em `content_enrollments`, nunca em `devotional_sessions`. Assim, concluir um devocional pelo catálogo não marca o devocional diário de nenhuma data. Sessão diária = `devotional_sessions` por data; leitura pelo catálogo = participação; revisitar = abrir de novo, sem novos registros.

### D-047 · Diário a partir de Explorar · **Registrada (técnica)** · 29/11/2026
Reflexões e orações de jornadas, estudos e devocionais do catálogo usam o mesmo `journal_entries` com `source = 'plan'` (valor já previsto na restrição da tabela, para evitar recriá-la) e `source_ref = "<tipo>:<conteúdo>/<etapa>"`, por exemplo `journey:jornada-conhecendo-jesus/jornada-conhecendo-jesus/01`. O índice único de `source_ref` garante um registro por etapa e tipo; salvar de novo atualiza o texto. A referência bíblica e o texto citado ficam em `journal_entry_refs`, como nos demais registros.

### D-048 · Categorias do Diário (inclui Gratidão) · **Registrada (produto/técnica)** · 29/11/2026 · *Interface substituída pela D-061*
O Diário tem cinco categorias: **Reflexões, Orações, Versículos, Gratidão e Registros livres**. Gratidão é só mais uma categoria de registro, sem fluxo, lembrete ou sistema próprio. Na migração v6 entra a coluna `category` (editável pelo usuário); a coluna antiga `kind` continua como "vaga de origem" (reflexão ou oração de um devocional ou etapa) e não muda ao editar, para manter a idempotência de D-040/D-047. Registros antigos recebem `verse` (vindos da Bíblia), `prayer` ou `reflection`. Cada categoria tem ícone e tom discretos dos tokens existentes, sempre acompanhados do nome (cor nunca é a única identificação).

### D-049 · Edição e exclusão no Diário · **Registrada (técnica)** · 29/11/2026
Editar muda título (opcional, até 120 caracteres), texto e categoria, e soma `revision`. O texto bíblico citado (`journal_entry_refs.quoted_text`, com a edição) nunca é reescrito; só registros livres podem acrescentar ou retirar passagens, sempre copiando o texto do banco bíblico no momento. Registros vindos da Bíblia, do devocional ou de Explorar mantêm a passagem de origem. Excluir pede confirmação e é exclusão lógica (`deleted_at`, `sync_state = 'dirty'`) do registro e de suas citações; grifos, favoritos e anotações do versículo são independentes e ficam. A data do registro (`entry_date`) é a data local de criação e não é editável nesta versão.

### D-050 · Rascunhos locais do Diário · **Registrada (técnica)** · 29/11/2026
O editor grava rascunho automaticamente no SQLite (`journal_drafts`, um por identidade e chave: `novo` ou `edit:<id>`), poucos instantes depois de cada alteração. Rascunho não é registro: não aparece na lista, não conta na Caminhada e não será sincronizado. Ao reabrir o editor, o rascunho é recuperado com aviso e opção de descartar. Ao sair com alterações, o app pergunta: continuar escrevendo, guardar rascunho ou descartar (descartar pede confirmação). Salvar remove o rascunho. Não há editor de texto rico.

### D-051 · Indicadores da Caminhada · **Registrada (produto/técnica)** · 29/11/2026
Tudo é calculado a partir dos registros de origem (sem tabela de agregados), por data local do aparelho e semana de segunda a domingo. Contam somente ações explícitas: devocional concluído (diário ou catálogo; o mesmo devocional no mesmo dia conta uma vez), capítulo marcado como lido no leitor, etapa de jornada, lição de estudo, dia do plano completado (todos os capítulos do dia marcados), conteúdo concluído e registro criado no Diário. Abrir telas, visitar capítulos e editar registros não são atividades. **Progresso bíblico** = capítulos únicos marcados no leitor ÷ 1.189 (AT 929, NT 260, por livro), limitado a 100%; visitas e releituras aparecem à parte. As marcações do plano continuam separadas do leitor (D-045) e aparecem como progresso do plano. **Sem sequência de dias e sem tempo dedicado** nesta versão: não há indicador já existente nem medição confiável de duração. Dias sem atividade não recebem cor, aviso ou mensagem.

### D-052 · Preparação dos dados pessoais para sincronização · **Registrada (técnica)** · 29/11/2026
Todas as entidades pessoais já têm id UUID v7, `owner_id`, datas de criação/edição em ISO UTC, exclusão lógica e `sync_state`. A v6 acrescenta `revision` aos registros do Diário (aumenta a cada edição ou exclusão) para detectar conflitos. Rascunhos, visitas de capítulo e posição de leitura são locais. A política de conflito proposta para a Etapa 6 (última edição vence por registro, com `revision` e `updated_at`; exclusão vence edição antiga) está em ARCHITECTURE.md §14 e **não está implementada**.

### D-053 · v1.0 somente Android, distribuída por APK · **Substituída pela D-075** · 30/11/2026
O VERBUM v1.0 é oficialmente suportado só no Android e distribuído inicialmente como **APK instalável**. A publicação na Google Play e na App Store fica adiada, e o desenvolvimento e a validação para iOS também. Login com Apple sai da v1.0 (D-005 atualizada); Google, e-mail com código, modo visitante e acesso gratuito continuam. Nada específico do iOS é instalado ou configurado. O código continua multiplataforma (React Native/Expo), sem recursos dedicados ao iOS, para permitir a expansão futura. Consequências: o identificador do pacote Android e a chave de assinatura precisam ser preservados em todas as atualizações do APK (senão a atualização falha ou exige desinstalar, perdendo os dados locais); os testes em aparelho passam a ser só em Android.

### D-054 · Banco remoto: espelho das entidades pessoais com RLS · **Registrada (técnica)** · 30/11/2026
O Supabase guarda só os dados pessoais autorizados: 13 tabelas em `public` que espelham as entidades locais sincronizáveis (auditoria em docs/reports/etapa-6-auditoria-entidades.md). **Ficam só no aparelho:** configurações do aparelho, identidades locais, rascunhos, posição de leitura e capítulos abertos. O banco bíblico e qualquer agregado nunca vão para o servidor.

- **Identificação:** os ids gerados no aparelho (UUID v7) são preservados. O dono é `auth.uid()`, imutável, e a conta excluída apaga tudo em cascata.
- **Proteção:** RLS ligada em todas as tabelas, com políticas de leitura, inclusão e alteração por `owner_id = auth.uid()`. Visitantes sem conta (`anon`) não têm nenhuma permissão. Não há DELETE pela API: a exclusão é lógica (tombstone), para que um item excluído não volte por outro aparelho.
- **Remoção definitiva:** acontece só na exclusão da conta ou na limpeza de tombstones com mais de 180 dias (`private.purge_tombstones`, a agendar no servidor).
- **Passagens do Diário:** a chave estrangeira composta (`entry_id`, `owner_id`) impede ligar uma passagem ao registro de outra conta.
- **Validação:** 175 verificações com duas contas, anon e sessão sem identidade, num Postgres 16 real com imitação do esquema `auth` do Supabase (supabase/rls-tests). Repetidas e aprovadas no projeto real `verbum-dev` em 30/11/2026, com o Security Advisor sem problemas.

### D-055 · Ordem da sincronização sem depender do relógio do aparelho · **Registrada (técnica)** · 30/11/2026
Cada gravação no servidor recebe um `server_version` de uma sequência global e o `server_updated_at` do servidor, carimbados por gatilho e impossíveis de forjar pelo app. O checkpoint de cada aparelho é o maior `server_version` recebido por tabela: o pull pede "o que mudou depois de N", sem trazer o histórico inteiro.

- **Revisões:** toda linha tem `revision`, que precisa aumentar a cada alteração. Uma escrita baseada numa revisão antiga é recusada com o código `PT409` (HTTP 409), e o app decide pela estratégia da entidade. No Diário e nas anotações, o texto não é sobrescrito em silêncio: a versão local vira uma "cópia em conflito" (D-008).
- **Datas:** as datas do aparelho (`created_at`, `updated_at`) são só informativas.
- **Limitação conhecida:** a ordem de confirmação de transações concorrentes pode deixar uma versão menor visível depois de uma maior. O pull da Etapa 6.6 relê uma pequena janela anterior ao checkpoint, o que não causa problema porque aplicar a mesma linha duas vezes não altera o resultado.

### D-056 · Sessão da conta e identidade local · **Registrada (técnica/produto)** · 30/11/2026
A sessão do Supabase Auth controla qual identidade local (`owners`) fica ativa; nunca mistura dados.

- **Visitante:** é o padrão e funciona sem internet e sem Supabase. A sessão é iniciada depois que os bancos abrem e não bloqueia a abertura do app.
- **Ao entrar:** a conta vira a identidade ativa (`owner_id` = id da conta). Os dados do visitante ficam onde estão: a incorporação à conta será uma escolha explícita (6.5).
- **Outra conta no mesmo aparelho:** troca para a identidade dela, sem enxergar os dados das outras.
- **Renovação:** a sessão é restaurada ao abrir o app. A renovação automática roda só com o app em primeiro plano (AppState).
- **Sem internet ≠ sessão encerrada:**
  - Uma falha de rede ao renovar mantém a conta ativa (`lastIssue = offline`).
  - Só a recusa do servidor (evento `SIGNED_OUT` que o usuário não pediu) leva ao estado `expired`. Nesse estado, os dados da conta continuam visíveis no aparelho, e o Perfil explica e oferece "Entrar novamente" ou "Usar como visitante".
- **Sair:** é `signOut({ scope: 'local' })`, que apaga a sessão do aparelho antes de chamar o servidor, então funciona sem internet. Depois a identidade volta ao visitante. Os dados da conta ficam guardados no aparelho, isolados: o visitante não os vê.
- **Pendente:** a escolha de apagar a cópia local ao sair e o aviso de alterações não sincronizadas (6.6/6.7).
- **Formas de entrar:** Google e e-mail só são ligados quando configurados e testados (`features/account/methods.ts`). Até lá aparecem como "em breve", sem simular login.

### D-057 · Armazenamento seguro da sessão (expo-secure-store) · **Registrada (técnica)** · 30/11/2026
- **Dependência:** `expo-secure-store` ~58.0.3, a versão do SDK 58, que funciona no Expo Go.
- **Onde a sessão fica:** no Android, os valores são cifrados com chave do Android Keystore. Os tokens nunca vão para o SQLite, para arquivos comuns ou para logs.
- **Tamanho:** como a sessão pode passar do tamanho aceito com folga, o valor é dividido em pedaços de até 480 caracteres, todos no próprio armazenamento seguro (`cloud/secureStorage.ts`). Um pedaço perdido descarta a sessão em vez de usá-la incompleta.
- **Backup:** o plugin `expo-secure-store` com `configureAndroidBackup: true` exclui esses valores do backup automático do Android. Uma chave do Keystore restaurada em outro aparelho não decifraria os valores; o usuário simplesmente entra de novo.
- **Alternativa recusada:** cifrar com AES e guardar no AsyncStorage, como faz o exemplo do Supabase. Exigiria mais duas dependências (`aes-js`, `react-native-get-random-values`) sem ganho para o Android.

### D-058 · Navegação em 3 abas: Início, Bíblia e Perfil · **Aprovada (responsável pelo produto)** · 30/11/2026
Substitui a D-006 (5 abas), a pedido do responsável, para simplificar a navegação no modelo do app DIEM.

- **Abas:** Início, Bíblia e Perfil.
- **Perfil** virou aba e é o espaço pessoal:
  - cartão da conta (visitante com "Entrar", conta conectada ou sessão encerrada, D-056);
  - atalhos grandes para **Diário**, **Caminhada** e **Explorar**;
  - **Guardados** (Favoritos, Grifos, Anotações), que continuam também na aba Bíblia;
  - **Conta e preferências**.
- **Diário, Caminhada e Explorar:** saíram das abas e são telas próprias da pilha, com voltar e sem barra de abas, nos mesmos endereços (`/diario`, `/caminhada`, `/explorar`). Os atalhos que já existiam continuam funcionando: cartão "Sua jornada" no Início, devocionais, registros.
- **Cabeçalho:** o avatar que abria o perfil saiu; o acesso agora é a aba.
- **Botão +:** o do Diário fica no canto, já que a tela não tem barra de abas.
- **Proposta:** foi mostrada em imagem antes do código e aprovada.

### D-059 · Explorar simplificado · **Aprovada (responsável pelo produto)** · 30/11/2026
A tela Explorar mostra só três blocos:

- a barra "Seus salvos";
- os 4 quadrados das categorias (Jornadas, Estudos, Planos, Devocionais);
- o destaque "Comece por aqui", que vira "Sua jornada" quando há uma jornada ativa.

O que saiu:

- **Busca de Explorar:** o campo e a tela `explorar-busca` foram removidos. A busca de devocionais dentro da categoria Devocionais continua.
- **Seções com a lista de conteúdos** (Jornadas, Estudos bíblicos, Planos de leitura, Devocionais), que repetiam o que cada quadrado já abre.

Junto, o `Button` passou a usar `textBreakStrategy="simple"` e `flexShrink`. A estratégia padrão do Android às vezes corta a última palavra de textos em negrito; o responsável viu "Conhecer a jornada" cortado no aparelho. A correção não pode ser reproduzida no navegador: confirmar no aparelho.

### D-060 · Ovelha animada nos estados vazios · **Aprovada (responsável pelo produto)** · 30/11/2026
O responsável decidiu manter como mascote a ovelha que já estava no app (`ovelha.webp`) e criar variações dela com animação leve e reação ao toque. As 7 poses foram aprovadas no canvas de design "VERBUM — Aparições da ovelha", depois de ajustes no rosto, nas orelhas e na pose dos Salvos.

- **Desenho:** vetorial próprio do projeto, refeito à mão a partir do estilo da `ovelha.webp`, com as mesmas cores (lã `#F7E5CE`, lenço `#4A5C27`, cascos `#543C2C`). Nenhuma imagem foi gerada por IA.
- **Camadas:** cada pose é um conjunto de camadas SVG em `app/assets/mascot/` (`<pose>--<camada>.svg`, viewBox 420). `npm run build:mascot` gera `src/components/mascot/layers.ts`.
- **Componente:** `Mascot` (`src/components/mascot/`) empilha as camadas com `SvgXml` e as anima com o `Animated` do React Native (`useNativeDriver`). As animações ficam em `poses.ts`.
- **Uso:** pela prop `mascot` do `EmptyState`, dentro do círculo `mascot.background`.
- **Sem dependência nova:** `react-native-svg` já estava no projeto. Reanimated e Lottie foram descartados para não exigir build de desenvolvimento nem arquivos de outra ferramenta. Tudo roda no Expo Go.
- **Movimento:** cada pose tem um ciclo leve contínuo; o toque dá um pulinho de 0,7 s. Com "Reduzir movimento" ligado no sistema, a ovelha fica parada e não pula.
- **Acessibilidade:** a ovelha é decorativa e fica escondida dos leitores de tela; o título do estado vazio já comunica a situação.
- **Regra mantida (§8 do DESIGN_SYSTEM):** só em estados vazios e no onboarding, nunca falando nem como elemento recorrente.

| Pose | Onde está em uso | Movimento |
| --- | --- | --- |
| `diario` | Diário vazio (substitui a imagem estática) | Escreve no caderno e balança a cabeça |
| `busca` | Busca bíblica sem resultado (a busca do Diário saiu na D-061) | Some atrás da Bíblia e espia de novo |
| `salvos` | Salvos, Favoritos, Grifos e Anotações vazios | Cochila respirando, com "zzz" |
| `boas-vindas` | Ainda não usada: reservada ao onboarding | Acena com a pata |
| `caminhada` | Ainda não usada: Caminhada sem atividade | Caminha no lugar |
| `offline` | Ainda não usada: sem conexão ou erro de sincronização (Etapa 6) | Nuvem que pinga |
| `concluido` | Ainda não usada: jornada ou devocional concluído | Pula de alegria |

As quatro poses ainda não usadas só entram numa tela com aprovação, quando o estado correspondente existir: onboarding, mensagem de offline ou tela de conclusão. A tela de entrada (`/entrar`) não foi alterada.

### D-061 · Diário sem categorias e sem busca · **Aprovada (responsável pelo produto)** · 30/11/2026
A pedido do responsável, o Diário ficou mais simples. Substitui a parte visível da D-048 e a busca do Diário da Etapa 5.

- **Editor:** não pede mais categoria. Um registro novo é "livre" ou, se começar de uma passagem, "versículo".
- **Lista:** sem filtros e sem campo de busca. Os registros continuam agrupados por período, do mais recente ao mais antigo.
- **Cartão e registro:** mostram data, título, texto, passagem e origem, sem ícone nem nome de categoria.
- **Caminhada:** o histórico diz "Registro no Diário"; só o versículo guardado da Bíblia mantém "Versículo guardado no Diário".
- **Dados preservados:** a coluna `category` continua no SQLite e no Supabase (D-054), com os valores dos registros antigos. Nada foi migrado nem apagado, e a mudança pode ser desfeita só na interface. Devocionais, jornadas e a Bíblia continuam gravando a categoria de origem.
- **Código sem uso na interface:** ficam por ora `CategoryTile`, `categoryIdentity` e a busca (`buildJournalSearch` e o filtro do `journalRepository.list`), ainda cobertos pelos testes de dados. Remover numa limpeza futura, se a decisão se mantiver.

### D-062 · Entrar com Google no Android: seleção nativa + `signInWithIdToken` · **Aprovada (técnica, Etapa 6.3)** · 01/12/2026
Como o login com Google funciona na v1.0 (só Android, D-053).

- **Biblioteca:** `@react-native-google-signin/google-signin` 17.0.0, a versão gratuita publicada no npm. Declara compatibilidade com Expo ≥ 52.0.40 e foi instalada com `npx expo install`. Abre a seleção de conta do próprio Android, sem navegador.
- **Fluxo:** a seleção devolve um ID token emitido para o cliente OAuth **Web** do VERBUM. O app entrega o token ao Supabase com `auth.signInWithIdToken({ provider: 'google', token })`. O Supabase confere assinatura, emissor, validade e público contra os Client IDs cadastrados no painel. A sessão resultante segue pelo gerenciador da 6.2 (`createSessionManager.completeSignIn`): armazenamento seguro, identidade local isolada, renovação e saída. Não há segundo sistema de autenticação.
- **Sem Firebase e sem config plugin:** o plugin da biblioteca, sem opções, liga o Google Services (exige `google-services.json`); com opções, só exige o esquema de URL do iOS. No Android sem Firebase nada no projeto nativo precisa mudar, então o plugin **não** entra no `app.json`. O Android reconhece o app pelo pacote + SHA-1 cadastrados no cliente OAuth Android do Google Cloud.
- **Nonce:** o SDK de login do Android usado pela versão gratuita não coloca nonce no ID token, e o Supabase só exige nonce quando o token tem um. A opção "Skip nonce check" do Supabase **fica desligada**. Nenhuma verificação de token é desligada para contornar configuração errada.
- **Escopos:** só os básicos (openid, e-mail, perfil). Sem `offlineAccess`, sem código de servidor, sem escopos extras, o que evita a verificação de app do Google.
- **Configuração pública:** `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (o Client ID Web, público). O segredo do cliente (`GOCSPX-…`) vai **só** no painel do Supabase. `tests/unit/noSecrets.test.ts` barra segredo, Client ID fixo no código e arquivos de credencial do Google.
- **Disponibilidade sem simulação:** o botão funciona quando o build tem Supabase, o Client ID Web e o módulo nativo. No Expo Go mostra "Na versão instalada"; sem Client ID, "Em breve". Nos dois casos fica desativado. O módulo só é carregado depois de confirmar que existe (`TurboModuleRegistry.get`), para o Expo Go não fechar.
- **Saídas tratadas:** cancelar (sem mensagem), toque duplo (uma tentativa só), sem internet, Google Play Services ausente, configuração errada (`DEVELOPER_ERROR`, SHA-1 ou pacote), token recusado pelo Supabase, serviço indisponível. Em toda falha depois da escolha da conta, a conta do Google é esquecida no aparelho, para a próxima tentativa perguntar de novo. Sair do VERBUM também a esquece.
- **Visitante:** ao entrar, a conta vira a identidade ativa; os registros do visitante ficam intactos sob `owner_id = 'guest'` e **não** são enviados. O ponto de integração da importação (Etapa 6.5) está documentado em `session.ts` (`adopt`).
- **Risco conhecido:** a versão gratuita usa o SDK de login legado do Google para Android, que o Google marcou como obsoleto em favor do Credential Manager. A versão com Credential Manager da mesma biblioteca é paga, e a alternativa citada pela Expo, `react-native-nitro-google-signin`, traz outra dependência nativa. Se o legado parar de funcionar, a troca fica restrita a `src/cloud/googleSignIn.ts` (interface `GoogleNativeLike`).

### D-063 · Identificador do pacote Android: `io.github.tonyhento.verbum` · **Aprovada (responsável pelo produto)** · 01/12/2026
Proposto em 01/12/2026 e aprovado definitivamente pelo responsável no mesmo dia. Está em `app/app.json` (`android.package`).

- **Por quê:** o formato de domínio invertido baseado no usuário do GitHub (`tonyhento`) é único e pertence ao responsável, sem exigir domínio próprio.
- **Regra:** este identificador é preservado em todos os builds (development, preview e release). Não alterar sem nova decisão.
- **Onde é usado:** no cliente OAuth Android do Google Cloud (com o SHA-1 da chave do EAS) e na identificação do app instalado. Trocar exigiria novo cliente OAuth e reinstalação, e os dados locais do app antigo não passariam para o novo.

### D-064 · Builds Android pelo EAS: development e preview (APK) · **Aprovada (técnica, Etapa 6.3)** · 01/12/2026
O login nativo não roda no Expo Go; precisa de um app instalado com o módulo nativo.

- **Onde compilar:** EAS Build (nuvem da Expo, plano gratuito com fila e limite mensal). No Windows dispensa Android Studio, JDK e SDK. `eas build --local` não funciona no Windows (só macOS/Linux/WSL). `npx expo run:android` funciona, mas exige Android Studio e assina com a chave de debug, que tem outro SHA-1.
- **Perfis (`app/eas.json`):**
  - `development`: development client, APK, distribuição interna. O JavaScript vem do PC (Metro), com recarga rápida.
  - `preview`: APK autônomo para testar como o usuário final, distribuição interna. **Não** é versão pública.
  - O `release` assinado fica para a 6.8.
- **Assinatura:** keystore Android gerado e guardado pelo EAS no primeiro build. É o mesmo para os dois perfis (um só SHA-1 a cadastrar). Não fica no Git. Para guardar uma cópia: `eas credentials -p android` → baixar keystore.
- **Variáveis:** o `.env` fica fora do Git e, por isso, fora do upload do EAS. As variáveis públicas (`EXPO_PUBLIC_*`) são cadastradas nos ambientes `development` e `preview` do EAS (`eas env:set`, visibilidade `plaintext` ou `sensitive`). Nunca `secret`: valores embutidos no app são públicos por natureza.
- **Dependência adicionada:** `expo-dev-client` ~58.0.22 (`npx expo install`), necessária para o perfil `development`. O Expo Go continua funcionando com `npm run start:go`.

### D-065 · Lumi: ilustrações dos estados vazios, Perfil reorganizado e "Conheça a Lumi" · **Aprovada (responsável pelo produto)** · 11/12/2026
Aprovada no canvas de design "VERBUM — protótipo da nova identidade", depois de ajustes do responsável.

- **Significado:** o propósito do VERBUM é aproximar as pessoas da Palavra de Deus por meio da tecnologia. Cristo é o Bom Pastor. A Lumi, a ovelhinha do VERBUM, representa o cristão em sua caminhada com Cristo, guiado pela luz da Palavra e cuidado pelo Pastor (Salmos 119:105). A grafia é sempre "Lumi".
- **Ícone do app:** continua o atual, só com a letra V. O ícone com a Lumi à frente do V foi **descartado**.
- **Estados vazios (`<EmptyState art="…">`):** quatro artes estáticas em PNG, com a esfera verde-clara já desenhada (sem círculo por trás). Cada uma foi recortada na borda da esfera, para todas aparecerem do mesmo tamanho (160 pt):
  - Diário: `app/assets/images/lumi/lumi-diario.png` (Lumi com a Bíblia verde junto ao peito) — **associação proposta**, aceita pelo responsável no protótipo;
  - Favoritos: `lumi-favoritos.png` (Lumi abraçando o coração vermelho) — **confirmada**;
  - Anotações: `lumi-anotacoes.png` (Lumi escrevendo no caderno) — **associação proposta**, aceita pelo responsável no protótipo;
  - Grifos: `lumi-grifos.png` (Lumi destacando a Bíblia com o marcador amarelo) — **confirmada**.
  A ovelha vetorial animada (D-060) continua na busca, nos Salvos e nas poses de reserva.
- **Diário:** título "Diário" no cabeçalho, ao lado da seta de voltar, como Favoritos, Grifos e Anotações (saem o título grande e a frase de abertura). No lugar de "Toque em + para escrever seu primeiro registro." fica "Toque aqui para escrever" com uma seta tracejada com uma volta apontando para o botão + (`FloatingActionButton hint`). Com rascunho: "Toque aqui para retomar".
- **Perfil:** cabeçalho com voltar e "Perfil" (`TopBar`), sem a marca V + VERBUM e sem o título grande. Diário, Caminhada e Explorar viram um grupo de lista igual ao das marcações (sem os cartões grandes coloridos). "Guardados" passa a "Suas marcações". Nova seção "Sobre" com "Conheça a Lumi", antes de "Conta e preferências". O voltar do Perfil volta à tela anterior ou, sem histórico, ao Início.
- **Bíblia:** sai o bloco "Suas marcações"; Favoritos, Grifos e Anotações ficam só no Perfil.
- **Conheça a Lumi (`/lumi`):** tela opcional da pilha, aberta pelo Perfil → Sobre. Sem aba nova e fora do onboarding; funciona no modo visitante. A ação "Ler Salmos 119:105" abre o leitor em Salmos 119 posicionado no versículo 105, na tradução e no tamanho de fonte escolhidos. A ilustração é a do Diário por enquanto; uma arte própria da Lumi para esta tela ficou para depois.
- **Tipografia:** a direção do Brand Book cita Lora e Inter; o app mantém Source Serif 4 e a fonte do sistema (D-009). Trocar fontes exige decisão nova.

### D-066 · Salmo 119 sem a letra hebraica no início das estrofes · **Aprovada (responsável pelo produto)** · 11/12/2026
A Bíblia Livre traz, entre colchetes editoriais, o nome da letra hebraica no início de cada estrofe do Salmo 119 ("[Nun]: Tua palavra é lâmpada…"). O responsável pediu que não apareça.

- **Como:** `displayVerseText` (`features/bible/verseText.ts`) tira só as 22 letras do acróstico no início do versículo e depois os colchetes editoriais. Vale para o leitor, a busca, as citações (Favoritos, Grifos, Anotações, Diário) e o devocional.
- **Texto preservado:** o banco não muda (D-018). Outros inícios editoriais com dois-pontos, como "[Dizendo]:" e "[Ela]:" no Cântico, continuam aparecendo.
- **Leitor:** ao abrir um versículo distante (ex.: Salmos 119:105), a lista só aparece depois de posicionada, sem piscar o começo do capítulo ou o rodapé.

### D-067 · Configurações: aparência, leitura, notificações, conta e sobre · **Aprovada (responsável pelo produto)** · 12/12/2026
Aberta pelo Perfil → Conta e preferências → Configurações. **Organização (ajustada em 12/12/2026 a partir de referências do responsável):** cartão da pessoa no topo e grupos em lista com rótulo discreto — Conta, Preferências (Aparência, Leitura, Notificações) e Sobre (Sobre o VERBUM, Conheça a Lumi). Cada linha mostra o valor atual à direita (ex.: Aparência · Claro) e abre uma tela própria em `src/app/configuracoes/` (`index`, `aparencia`, `leitura`, `notificacoes`, `sobre`). Em Leitura, a fonte é escolhida por cartões "Aa" e há uma prévia real de Salmos 119:105 lida do banco.

- **Aparência:** Claro (padrão), Escuro e Automático. A escolha vale na hora, em todas as telas, e fica na tabela `settings` do aparelho (`themePreference`), como já era. No Automático, o app acompanha a aparência do sistema em tempo real (`useColorScheme`, `userInterfaceStyle: automatic`); nos outros, ignora mudanças do sistema. Não é sincronizada com a conta: é uma preferência do aparelho.
- **Leitura:** os mesmos controles da folha "Aparência da leitura" do leitor (`ReaderAppearanceControls`), sobre a mesma preferência por identidade (D-036). Nada duplicado.
- **Notificações:** lembretes locais reais de leitura bíblica e de devocional, cada um ligado ou desligado e com horário (06:00 a 22:00, horários fixos, sem seletor nativo extra). Agendados no próprio aparelho, uma vez por dia; nenhum servidor nem push. Textos sem cobrança (princípio 9). A permissão só é pedida ao ligar um lembrete; se o sistema bloquear, a tela oferece abrir os ajustes do aparelho. Preferência em `settings` (`reminderReading`, `reminderDevotional`, formato `on|07:00`).
- **Conta:** nome, e-mail e forma de entrar; sair da conta com a mesma confirmação do Perfil (`useSignOutConfirm`). Autenticação inalterada.
- **Sobre o VERBUM:** versão (de `app.json`), texto bíblico e banco, fonte e ícones, de forma discreta. A política de privacidade não aparece: ainda não há endereço publicado (PER-08).
- **Dependência adicionada:** `expo-notifications` ~58.1.10 (versão do SDK 58), único jeito de agendar lembretes locais no Android. Plugin no `app.json` com o ícone monocromático e a cor da marca. Como é um módulo nativo, o app instalado só ganha os lembretes num APK novo; no Expo Go, os lembretes locais funcionam no Android.

### D-068 · Revisão do texto bíblico: 93 correções aplicadas na geração do banco · **Aprovada (responsável pelo produto)** · 12/12/2026
O responsável encontrou "por interesse por interesse" em Judas 1:11 e pediu a revisão de toda a Bíblia.

- **Varredura:** todos os 31.102 versículos, por palavras e expressões repetidas, palavras fora do dicionário, acento trocado, pontuação dupla e espaços junto aos colchetes. Cada achado foi lido no contexto. Relatório completo: `docs/reports/revisao-texto-biblico-2026-12.md`.
- **Resultado:** 93 correções em 91 versículos — 8 palavras repetidas, 48 de ortografia, 31 de pontuação e espaçamento, e 6 reconstruções de trechos com erro evidente (Nm 16:33, Sl 17:7, Js 6:13, 2Sm 16:2, Jr 49:5, Ez 29:8), que pedem revisão humana antes da publicação.
- **Como:** `app/scripts/data/errata-verbum-2026-12.json`. O protótipo continua sem edição; `npm run build:bible` aplica cada correção (o trecho "antes" precisa existir uma única vez no versículo, senão a geração falha — verificação V13) e grava em `text_changes`. O app troca o banco no aparelho sozinho, porque o identificador do build mudou. Grifos, favoritos e anotações guardam só a referência e continuam valendo.
- **Proteção:** `tests/data/bibleDatabase.test.ts` falha se voltar a existir palavra repetida por engano (com uma lista das repetições legítimas do português).

### D-069 · Devocional sem campo de escrita em Reflexão e Oração · **Aprovada (responsável pelo produto)** · 13/12/2026
As etapas Reflexão e Oração do devocional (do dia e da biblioteca) ficam só para ler e meditar: saem os campos "O que ficou com você?" e "Registrar uma oração no Diário". Registros já salvos no Diário continuam lá. As etapas das jornadas e estudos mantêm o campo de resposta. No mesmo ajuste, o `Button` passou a empilhar o rótulo em coluna: no Android, "Começar jornada" quebrava uma palavra por linha.

### D-070 · Lembretes em qualquer horário, de 15 em 15 minutos · **Aprovada (responsável pelo produto)** · 13/12/2026
Aprovada no canvas "VERBUM — Notificações com horário livre". Substitui os horários fixos da D-067.

- Configurações → Notificações tem um grupo "Lembretes diários" com Devocional do dia e Leitura bíblica.
- Ao ligar, o lembrete é agendado no horário atual e abre um ajuste pequeno: − horário +, de 15 em 15 minutos, dando a volta no dia (23:45 → 00:00). Segurar − ou + continua andando. "Pronto" agenda e fecha o ajuste; a linha fica só com "Todos os dias às HH:MM". Tocar nessa linha reabre o ajuste. Sair da tela com o ajuste aberto guarda o horário escolhido.
- `stepReminderTime` em `features/reminders/reminders.ts`; o formato salvo continua `on|HH:MM`.

### D-071 · Lembretes confiáveis no Android (alarme exato, teste e Xiaomi) · **Aprovada (técnica)** · 13/12/2026
No APK preview em um Xiaomi, nenhum lembrete chegou. Sem a permissão de alarme exato, o Android agenda um alarme "aproximado", que o sistema pode atrasar e, em celulares com economia de bateria agressiva, descartar com o app fechado.

- `app.json`: permissão `android.permission.SCHEDULE_EXACT_ALARM`. Ao ligar um lembrete, se o sistema ainda não permitiu, o app abre a tela "Alarmes e lembretes" (Android 12+). A tela de Notificações mostra um aviso com botão enquanto faltar essa permissão.
- "Enviar um lembrete de teste": agenda um aviso para 10 segundos depois, para conferir se o aparelho entrega.
- Ao abrir o app, os lembretes ligados são reagendados (`reapplyReminders`), porque alguns aparelhos apagam agendamentos ao reiniciar ou limpar apps.
- Em Xiaomi, Redmi e Poco, a tela explica como liberar "Início automático" e bateria "Sem restrições", com atalho para os ajustes do app.
- Requer APK novo (permissão nova no manifesto).

### D-072 · VERBUM no navegador: site na raiz e app em /app · **Aprovada (responsável pelo produto)** · 30/12/2026
O responsável pediu que o endereço `https://hentony.duckdns.org:3400/` mostre o site de apresentação, com entrada pelo computador e instalação no celular. Desde a D-075, a web é o jeito principal de usar, no lugar do APK.

- **Endereços:** site em `/`; app web em `/app/`; endereços antigos do app na raiz são redirecionados (`servidor-verbum.conf`). O banco do navegador é do endereço inteiro, então quem já usava não perde registros.
- **Geração:** `npm run build:web` monta `publicar/` (no Git desde a D-075, para o servidor atualizar a partir do GitHub). O caminho `/app` só entra nesse build (`app.config.js`); Android não muda.
- **Banco:** expo-sqlite no navegador exige os cabeçalhos COOP `same-origin` e COEP `require-corp`. Não há transação exclusiva na web: `exclusive.web.ts` usa fila + BEGIN/COMMIT. Só uma aba por vez abre o banco.
- **Login:** Google por redirecionamento (Supabase, PKCE), em `cloud/googleWeb.ts` e `bootstrap.web.ts`. A sessão fica no armazenamento do navegador, porque não há Android Keystore. Exige URI de redirecionamento no Google Cloud e Redirect URL no Supabase.
- **Sem promessa falsa:** a tela de entrada na web diz que os registros ficam no navegador até a sincronização (6.6). Lembretes não existem na web; a tela de Notificações explica.
- **Instalar:** manifesto e service worker (abre sem internet depois da primeira visita).
- **Dependências:** `react-native-web` e `@expo/metro-runtime`, exigidas pelo Expo para gerar a versão web.

### D-073 · Layout de computador no app web e carrossel no site · **Aprovada (responsável pelo produto)** · 30/12/2026
O responsável viu que o app, no computador, ainda parecia tela de celular, e pediu um carrossel dos horários no site pelo celular.

- **App web a partir de 1000 px** (`useDesktop`): menu lateral (`SideNav`) no lugar da barra de abas; Início e Perfil em duas colunas (`Columns`); livros da Bíblia em três colunas (`BookGrid`); leitura continua na coluna de 680 px. No Android nada muda: `useDesktop` é sempre falso.
- **Menu lateral:** mostra também Explorar, Diário e Caminhada. Não altera a D-058, que vale para as abas do celular.
- **Site abaixo de 720 px (escolhido pelo responsável em 31/12/2026 entre quatro modelos):** leque dos horários que começa fechado, se abre, gira sozinho (com botão Pausar) e em que o cartão tocado vira a tela daquele horário; recursos em cartões que passam de lado, com telas ampliadas; privacidade, instalação e final resumidos. Fica em `celular.css` e `celular.js`; a versão de computador não muda.

### D-074 · Pinturas próprias no lugar das fotos · **Aprovada (responsável pelo produto)** · 31/12/2026
O responsável pediu para trocar as imagens antigas do app pelas pinturas criadas para o site.

- **Saem** `vale.webp`, `devocional-livro.webp`, `devocional-arco.webp` e `devocional-paginas.webp`, de origem não documentada. Continuam só em `prototype/`, que não é publicado.
- **Entram** 11 cenas em `app/assets/images/capas/` (1200 × 750), desenhadas por código em `arte/` (`LARGO=1 python arte/cenas.py`).
- **Capas dos devocionais:** uma por tema, no máximo 4 usos cada, sem repetir em dias seguidos. Textos, referências e reflexões não mudaram. Jornadas, estudos e o plano usam as mesmas cenas.
- **Site:** a paisagem da versão de computador e as telas do app foram refeitas com as novas imagens.

### D-075 · App instalado pelo navegador, sem APK · **Aprovada (responsável pelo produto)** · 31/12/2026
O responsável decidiu que o VERBUM será usado como o LIFE: instalado pelo navegador, no Android e no iPhone, sem arquivo APK. Substitui a D-053.

- **Uma só versão:** `/app` atende Android, iPhone e computador. Quem publica no servidor atualiza todo mundo; não há build EAS para distribuir.
- **Site:** saem o botão e a pasta do APK. Os passos de instalação seguem os do LIFE.
- **iPhone:** o app instalado guarda os dados separado do Safari. O site orienta a instalar antes de escrever.
- **Lembretes:** dependiam do APK. Ficam indisponíveis até existir envio por servidor (Web Push). O site deixou de prometê-los.
- **Código nativo:** continua no projeto, sem distribuição. Quem usa o APK antigo não tem os registros levados para a versão nova.

### D-076 · Política de privacidade completa · **Aprovada (responsável pelo produto)** · 31/12/2026
O responsável pediu para eliminar os campos "A definir". O texto descreve só o que existe hoje: registros apenas no aparelho; na conta, nome, e-mail e endereço da foto.

- **Removidos:** relatórios de falha, encarregado (há um canal de contato) e menções à sincronização.
- **Exclusão da conta:** por e-mail, em até 15 dias, até existir no app (6.7). Exige apagar o usuário no painel do Supabase.
- **Rever o texto** quando houver sincronização (6.6), avisos ou qualquer coleta nova. Sem revisão jurídica.

## Rejeitadas / substituídas

Nenhuma até o momento.
