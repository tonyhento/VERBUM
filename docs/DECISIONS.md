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

## Aguardando aprovação

### D-001 · Detalhes da stack · Proposta
Expo SDK estável atual, TypeScript `strict`, Expo Router, Zustand para estado de UI, Jest + React Native Testing Library, Maestro para E2E. Sem Redux, sem TanStack Query, sem ORM na 1.0 (SQL direto em repositórios tipados).
**Por quê:** menor número de dependências que cobre a complexidade real do app.

### D-002 · Dois bancos SQLite · Proposta
`bible-blivre-2018.db` (somente leitura, empacotado, com FTS5) e `user.db` (migrações). Atualizar a Bíblia nunca toca os dados do usuário.

### D-003 · Fonte oficial do texto bíblico · Proposta
Gerar o banco a partir do arquivo oficial da Bíblia Livre publicado no eBible.org (USFM, edição de fevereiro de 2018) + arquivo de errata versionado do VERBUM, com checksum. Até obter o arquivo oficial, usar `dist/bible.js` (já validado em contagem). O ambiente desta sessão não acessa o eBible pela rede; o download deve ser feito por você ou numa etapa com acesso.

### D-004 · Conta própria (criar conta / entrar) · Proposta
O contexto pede "criar uma conta" e "entrar em conta existente" além do Google. Opções:
1. **E-mail com código de 6 dígitos (OTP) — recomendada:** sem senha para esquecer, funciona bem no celular sem depender de links.
2. E-mail e senha: familiar, mas exige fluxo de recuperação de senha.
3. Somente Google (e Apple): menos telas, mas exclui quem não quer usar conta de terceiros.

### D-005 · Entrar com Apple no iOS · Proposta (alteração de escopo)
A diretriz 4.8 da App Store exige, quando há login com Google, uma opção equivalente que limite os dados a nome e e-mail e permita ocultar o e-mail. A dispensa só vale para apps que usam exclusivamente o próprio sistema de contas. **Recomendação:** incluir "Continuar com Apple" no iOS. Sem isso, há risco de rejeição na revisão.

### D-006 · Aba Devocional do protótipo · Proposta
O protótipo tem as abas Início, Bíblia, **Devocional**, Explorar, Diário. O contexto oficial define Início, Bíblia, Explorar, Diário, **Caminhada**. Proposta: remover a aba Devocional; o devocional é aberto pela Home (cartão principal) e listado no Explorar; criar a aba Caminhada.

### D-007 · Modelo de sincronização · Proposta
Trocar o documento JSON único por usuário (`verbum_sync`) por tabelas por entidade com exclusão lógica e cursor de sincronização (ver ARCHITECTURE.md §6). Escala melhor, evita trafegar o diário inteiro e facilita exclusão e exportação.

### D-008 · Conflito de edição no diário · Proposta
Se o mesmo registro for editado em dois aparelhos antes de sincronizar, manter a versão do servidor e salvar a local como "cópia em conflito". Nenhum texto se perde.

### D-009 · Tipografia nativa · Proposta
Interface na fonte do sistema (SF Pro / Roboto). Texto bíblico e títulos editoriais em serifa embarcada de licença OFL — sugestões: **Source Serif 4** (sóbria, ótima em tamanhos pequenos) ou **Literata** (feita para leitura longa em telas). O protótipo usa a serifa do sistema, que no Android cai para uma fonte genérica.

### D-010 · Paleta do tema escuro · Proposta
Valores em DESIGN_SYSTEM.md §2, a validar com teste de contraste e protótipo visual.

### D-011 · Cores de grifo · Proposta
1.0 com uma cor (amarelo, como no protótipo). Múltiplas cores ficam para 1.x, salvo pedido.

### D-012 · Fuso da data editorial · Proposta
O protótipo fixa `America/Cuiaba` para todos. Para um app público, quem está em outro fuso (Acre, Noronha, exterior) veria o devocional trocar fora da meia-noite local.
1. **Fuso do aparelho — recomendada:** o devocional muda à meia-noite de cada pessoa; o ciclo continua ancorado em 26/11/2026.
2. Manter Cuiabá para todos (comportamento atual do protótipo).

### D-013 · Ícones · Proposta
Usar Lucide (`lucide-react-native`, licença ISC), que tem o mesmo traço arredondado do protótipo e funciona igual nas duas plataformas.

### D-014 · Anotação × registro do diário · Proposta
"Adicionar anotação" cria uma nota curta presa ao versículo, visível no leitor por um ícone discreto. "Adicionar ao diário" cria um registro de reflexão/oração com citação do versículo. São entidades separadas.

### D-015 · Dados do protótipo web · Proposta
Os dados no `localStorage` do protótipo não migram para o app. Confirmar se o protótipo teve usuários reais; se teve, avaliar exportação/importação por arquivo.

### D-016 · Analytics e relatórios de erro · Proposta
1.0 sem analytics de comportamento. Opcional: relatórios de falha sem conteúdo pessoal (ex.: Sentry com coleta de PII desativada). Exige menção na política de privacidade.

### D-017 · Exportar meus dados · Proposta (alteração de escopo)
Exportar o diário e anotações em arquivo (texto ou JSON) a partir do Perfil. Atende ao direito de portabilidade da LGPD e dá segurança a quem usa sem conta.

### D-018 · Política de errata do texto bíblico · Proposta
Manter as correções do VERBUM (413 correções pontuais em 394 versículos, padronização de espaços em 1.171 versículos — 1.537 versículos alterados — mais a correção anterior de Apocalipse 6:1) como arquivo de errata versionado, aplicado no build; registrar a alteração nos créditos (exigência da licença) e enviar as correções aos autores da Bíblia Livre. Nunca corrigir por motivo doutrinário.

### D-019 · Texto de crédito da Bíblia Livre · Proposta
Ver divergência de licença em CONTENT_AND_LICENSING.md §1.3. Proposta de crédito no Perfil:
> Bíblia Livre (BLIVRE), fevereiro de 2018. Copyright © Diego Santos, Mario Sérgio e Marco Teles. Licença Creative Commons Atribuição (versão a confirmar). Reprodução permitida desde que devidamente mencionados fonte e autores. Texto com correções de ortografia, gramática e pontuação feitas pelo VERBUM. Fonte: eBible.org.

### D-020 · Conteúdo devocional · Proposta
Manter os 30 devocionais adaptados de Spurgeon (domínio público), escrever a etapa de Oração para cada um e passar por revisão editorial interdenominacional. Ampliar o ciclo em versões futuras.

## Rejeitadas / substituídas

Nenhuma até o momento.
