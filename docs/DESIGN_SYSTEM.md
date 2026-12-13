# VERBUM — Design System

Direção criativa: **Native Editorial / Sacred Editorial**. Qualidade de app nativo Apple, sofisticação editorial, baixa densidade de informação, sensibilidade espiritual sem decoração religiosa excessiva.

Origem dos valores: tokens extraídos de `prototype/dist/style.css` do protótipo aprovado e implementados em `app/src/theme/` (Etapa 1). Cada token no código traz um comentário com o seletor CSS de origem. Itens marcados **(proposta)** ainda precisam de aprovação.

## 1. Princípios visuais

1. **Uma coisa importante por vez.** Cada tela tem um foco claro; o resto recua.
2. **Texto bíblico é protagonista.** Serifa, entrelinha generosa, nada competindo com ele.
3. **Nativo, não genérico.** Listas agrupadas no estilo iOS, botões em pílula, cantos suaves, ícones de traço fino.
4. **Cor com intenção.** Verde floresta para ação e identidade; cores quentes pontuais; sem gradientes chamativos.
5. **Movimento funcional.** Animações curtas que explicam mudança de estado; nunca bloqueiam a leitura.

Evitar: gradientes excessivos, glassmorphism desnecessário (a barra de navegação com desfoque do protótipo é a única exceção aprovada), sombras pesadas, excesso de cartões, visual de dashboard, decoração religiosa excessiva, imagens repetitivas só de natureza.

## 2. Cores

### Tema claro (aprovado — protótipo)

| Token | Valor | Uso |
| --- | --- | --- |
| `color.background` | `#F5F5F7` | Fundo das telas ("paper") |
| `color.surface` | `#FFFFFF` | Cartões, grupos, campos |
| `color.text.primary` | `#17191A` | Texto principal ("ink") |
| `color.text.secondary` | `#545961` | Texto auxiliar ("dim") |
| `color.brand` | `#176344` | Verde floresta: botões, links, item ativo |
| `color.brand.deep` | `#133F31` | Marca V, onboarding, botão primário do onboarding |
| `color.brand.tint` | `#E4F2E9` | Fundos de versículo, botão secundário, item ativo da navegação |
| `color.separator` | `#DADDE0` | Linhas e bordas |
| `color.warm.tint` | `#F4EBDD` | Tile quente (jornadas) |
| `color.warm.ink` | `#775826` | Ícone sobre tile quente |
| `color.highlight` | `#F9E9AA` | Grifo de versículo |
| `color.danger.tint` | `#FBE7E5` | Botão destrutivo (fundo) |
| `color.danger` | `#982824` | Botão destrutivo (texto) |
| `color.toast` | `#173B2B` | Toast |
| `color.onboarding.background` | `#F8F7F3` | Fundo do onboarding |
| `color.onboarding.secondary` | `#E4EDE0` | Botão "Usar sem conta" |
| `color.mascot.background` | `#E7EEE5` | Círculo atrás da ovelha |

Alto contraste (aprovado — `prefers-contrast: more`): `text.secondary #30353A`, `separator #73797D`, `brand #104D34`, cartões com borda de 1 px.

### Tema escuro **(aprovado — D-010, 12/12/2026)**

Escolhido em Configurações → Aparência (Claro · Escuro · Automático). O padrão para novos usuários continua `light`. Grafite levemente esverdeado, sem preto absoluto; cartões em cinza-escuro; texto em branco suave; o verde da marca é o destaque.

| Token | Valor |
| --- | --- |
| `color.background` | `#161B19` |
| `color.surface` | `#1F2522` |
| `color.text.primary` | `#ECEFEC` |
| `color.text.secondary` | `#B0B8B3` |
| `color.brand` | `#62BE90` (texto sobre ele: `#0F1412`) |
| `color.brand.tint` | `#1F3A2E` |
| `color.separator` | `#2F3632` |
| `color.highlight` | `#5A4C1C` (texto sobre ele: `text.primary`) |

Todos os pares texto/fundo passam AA (4,5:1), verificados em `tests/unit/theme.test.ts`. O fundo da janela nativa (`expo-system-ui`), a barra de status e o tema da navegação acompanham o tema escolhido.

### Cores de grifo **(aprovadas — D-031, substitui a D-011)**

| Cor | Claro (aprovado) | Escuro (proposta D-010) |
| --- | --- | --- |
| Amarelo | `#F9E9AA` (cor do protótipo) | ver `highlightPalettes.dark` |
| Verde | `#D3EDD9` | idem |
| Azul | `#D3E5F5` | idem |
| Rosa | `#F7D9E3` | idem |
| Lavanda | `#E3DCF4` | idem |

Grifo é fundo atrás do texto, nunca cor do texto. Contraste do texto principal sobre cada cor ≥ 4,5:1 nos dois temas (`tests/unit/theme.test.ts`). A cor nunca é a única pista: o leitor de tela anuncia "grifado em amarelo", e as listas mostram o nome da cor.

Seleção de versículos: borda e sublinhado na cor da marca (não é um sexto grifo), para não se confundir com um grifo existente.

## 3. Tipografia

| Papel | Protótipo (web) | Proposta nativa (D-009) |
| --- | --- | --- |
| Interface | `-apple-system`, Segoe UI, system-ui | **Aprovado (D-009):** fonte do sistema — SF Pro (iOS) e Roboto (Android) |
| Texto bíblico e títulos editoriais | `ui-serif`, Georgia | **Aprovado (D-009):** Source Serif 4 (OFL), pesos 400, 400 itálico, 600 e 700 |
| Marca V | Serifa | Desenho vetorial próprio (SVG) |

### Escala (valores do protótipo convertidos para pt, base 16)

| Token | Tamanho / altura de linha | Peso | Uso |
| --- | --- | --- | --- |
| `type.display` | 35–56 / 1,06, tracking −4,9% | 760 → Bold | Título de tela (`h1`) |
| `type.hero` | 30–48 / 1,05, tracking −4,6% | Bold | Título do devocional na Home |
| `type.title` | 21 / 1,17, tracking −2,5% | Semibold | Título de cartão e seção |
| `type.body` | 16 / 1,55 | Regular | Texto corrido |
| `type.callout` | 15 / — | Semibold | Botões |
| `type.footnote` | 14 / — | Medium | Rótulos, eyebrow, legendas |
| `type.caption` | 13 / — | Semibold | Chips |
| `type.scripture` | 18–32 (ajustável, padrão 22) / 1,7 | Regular serif | Leitor bíblico |
| `type.scripture.heading` | 30–42 / 1,15 | Bold serif | Título do capítulo |
| `type.verseNumber` | 12 / 1 | Bold sans | Número do versículo (sobrescrito) |
| `type.quote` | 22–31 / 1,2 | Regular serif | Palavra do dia |

Respeitar o tamanho de fonte do sistema (Dynamic Type / escala de fonte do Android) com limite máximo para não quebrar layout. O ajuste de fonte do leitor é independente e soma-se a isso.

## 4. Espaçamento, raios e elevação

| Token | Valor |
| --- | --- |
| `space.1…8` | 4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 |
| Margem lateral da tela | 18–20 (telefone) |
| Largura máxima de leitura | 680 (tablets) |
| `radius.sm` | 8 (versículo selecionado) |
| `radius.md` | 12–14 (campos, tiles, grade de capítulos) |
| `radius.lg` | 20 (cartões e grupos) |
| `radius.xl` | 22–26 (capa do devocional) |
| `radius.pill` | 999 (botões, navegação) |
| `elevation.nav` | sombra `0 5 24` com 11% de opacidade verde escuro |
| `elevation.fab` | sombra `0 6 18` com 18% de opacidade |

Sem outras sombras. Cartões são separados do fundo por cor, não por sombra.

## 5. Componentes base

| Componente | Descrição (do protótipo) |
| --- | --- |
| `Button` | Pílula, altura mín. 44. Variantes: `primary` (verde), `soft` (tint), `danger` |
| `TextButton` | Link verde sem fundo, alvo 44 |
| `IconButton` | Círculo 44, fundo `surface` |
| `ListGroup` / `ListItem` | Grupo arredondado 20, itens 70 de altura, tile 40 à esquerda, chevron à direita, separador recuado |
| `Tile` | Quadrado 40, raio 11, ícone 22 |
| `Card` | Raio 20, padding 20, fundo `surface` (ou `brand.tint` para versículo) |
| `HeroDevotional` | Capa + título + referência + botão; empilhado no telefone |
| `SegmentedFilter` | Trilho cinza `#E7E8EB`, segmento ativo branco |
| `ProgressBar` | 9 de altura, verde |
| `Chip` | Pílula tint, texto 13 |
| `TabBar` | Flutuante, pílula, 3 itens (Início, Bíblia, Perfil — D-058), item ativo com fundo tint e traço 2,35 |
| `Toast` | Pílula verde escura acima da tab bar, some em 2,5 s |
| `Sheet` / `Dialog` | Ações do versículo e confirmação de exclusão; no nativo usar bottom sheet |
| `VerseText` | Número sobrescrito + texto serifado; estado grifado e selecionado |
| `EmptyState` | Ilustração em círculo + título + texto curto + dica |
| `FAB` | Botão circular 58 verde para novo registro no Diário |
| `Avatar` | Inicial do nome em círculo tint |

## 6. Iconografia

Traço de 1,7 (ativo 2,35), cantos e terminações arredondados, grade 24×24, sem preenchimento. Biblioteca: **Lucide React Native (D-013 aprovada)**.

| Uso | Protótipo | Lucide |
| --- | --- | --- |
| Início | casa | `House` |
| Bíblia | livro aberto | `BookOpen` |
| Explorar | bússola | `Compass` |
| Diário | caderno | `NotebookPen` |
| Caminhada | — (nova aba) | `Footprints` |
| Item de lista | chevron CSS | `ChevronRight` |
| Futuro: salvar, calendário, check, adicionar | ícones próprios | `Bookmark`, `Calendar`, `Check`, `Plus` |

A escolha de `Footprints` para a Caminhada é nova e pode ser revista.

## 7. Movimento e háptica

| Situação | Comportamento |
| --- | --- |
| Transição entre telas | Push nativo (stack) |
| Abrir ações do versículo | Bottom sheet com mola suave (~250 ms) |
| Grifar/favoritar | Fade de cor 150 ms + háptica leve (`selection`) |
| Concluir devocional ou dia do plano | Háptica `success` + microanimação de check |
| Excluir | Háptica `warning` na confirmação |
| Reduzir movimento ativo no sistema | Substituir animações por fades curtos |

Tokens em `motion` (`app/src/theme/metrics.ts`): durações `fast` 150 ms, `base` 250 ms, `slow` 350 ms, `toastDuration` 2 500 ms; curvas cubic-bezier `standard` (0.2, 0, 0, 1), `decelerate` (0, 0, 0, 1), `accelerate` (0.3, 0, 1, 1) e `fade` (0.4, 0, 0.2, 1), para uso com `Easing.bezier(...)`. Háptica (Etapa 2, `services/feedback.ts`): seleção leve ao tocar num versículo; impacto leve ao grifar, favoritar e copiar; sucesso ao salvar anotação ou registro no Diário. Nada vibra ao rolar ou navegar.

BottomSheet: sobe com `base` + `standard`; com "reduzir movimento" ligado, aparece sem animação.

## 8. Imagens e ilustração

- **Capas aprovadas do protótipo** (preservar): `vale.webp` (vale ao amanhecer, 1500×1000), `devocional-livro.webp` (livro de linho verde sobre pedra, 1224×426), `devocional-arco.webp` (arco de pedra iluminado, 1224×361), `devocional-paginas.webp` (páginas abertas, 1224×401).
- **Ovelha** (D-060): ovelha creme com lenço verde, estilo flat suave. Usar só em estados vazios e onboarding, dentro do círculo `mascot.background`. Nunca como personagem falante ou elemento recorrente da interface.
  - **Lumi (D-065):** nos estados vazios de Diário, Favoritos, Anotações e Grifos use `<EmptyState art="…">` com as artes estáticas de `app/assets/images/lumi/`. A esfera verde-clara já faz parte da arte: não coloque círculo, cartão ou moldura por trás. Mantenha as cores originais (coração vermelho, marcador amarelo).
  - **No app:** use `<EmptyState mascot="…">`, que mostra o componente `Mascot` (vetorial e animado) num quadro de 148 pt dentro do círculo de 160. A `ovelha.webp` original continua como referência de estilo.
  - **Poses:** `diario`, `busca`, `salvos`, `boas-vindas`, `caminhada`, `offline` e `concluido`. Uso de cada uma na D-060.
  - **Movimento:** ciclo leve e contínuo de 0,8 a 4 s, mais um pulinho de 0,7 s ao toque. Com "Reduzir movimento", tudo fica parado. Nada de som nem vibração.
  - **Arquivos:** camadas em `app/assets/mascot/`. Depois de editar uma camada, rode `npm run build:mascot`. As animações ficam em `src/components/mascot/poses.ts`.
  - **Pose nova:** desenhar no mesmo estilo e no viewBox 420, conferir dentro do círculo (os cantos do quadro são cortados) e registrar a pose na D-060.
- Novas capas devem variar com o conteúdo do devocional (objetos, arquitetura, luz, texturas, pessoas sem rosto identificável), mantendo paleta terrosa/verde e luz natural lateral.
- A procedência e a licença de todas as imagens devem constar em CONTENT_AND_LICENSING.md antes da publicação.
- Gerar versões @2x/@3x adequadas; capas atuais têm 1224 px de largura, suficiente para telefones, mas a proporção panorâmica precisa ser reavaliada para o recorte vertical do hero no celular.

## 9. Marca

- Logotipo: letra **V** serifada em quadrado arredondado (`#133F31`, raio ~30% do lado) + wordmark "VERBUM" com tracking largo.
- No protótipo, a marca é texto CSS. No app, `BrandMark` reproduz o símbolo com Source Serif 4.
- **Provisório:** `app/assets/icon.png`, ícone adaptativo Android e favicon foram gerados a partir desse símbolo apenas para não exibir o logotipo do Expo. **Pendente:** arquivo vetorial oficial do logotipo, ícone final e splash.

## 10. Implementação (Etapas 1 e 2)

| Arquivo | Conteúdo |
| --- | --- |
| `app/src/theme/colors.ts` | `palette` (valores institucionais), `lightColors` (aprovado), `lightHighContrastOverrides`, `darkColors` (proposta) |
| `app/src/theme/typography.ts` | `fontFamilies`, `textVariants` (19 estilos), `readerFontSize` (18–32, padrão 22) |
| `app/src/theme/metrics.ts` | `spacing`, `radii`, `opacity`, `elevation`, `iconography`, `motion`, `layout` |
| `app/src/theme/fonts.ts` | Fontes registradas no expo-font |
| `app/src/theme/index.tsx` | `ThemeProvider`, `useTheme()`, `buildTheme()`, `resolveScheme()` |

**Pesos:** o CSS usa pesos intermediários (650, 680, 690, 710, 760) que o nativo não tem. Conversão: 650 → 600, 680–710 → 700, 760 → 800.

**Tamanhos:** cada `clamp()` do CSS foi convertido para o valor mínimo, que é o aplicado em telefones (ex.: h1 = 35 pt, título do devocional = 30 pt).

**Fonte do sistema ampliada:** respeitada em todos os textos; títulos grandes limitados a 1,3× (`maxFontSizeMultiplier`).

**Componentes base** (`app/src/components/`, 25):

| Pedido na Etapa 1 | Componente | Observação |
| --- | --- | --- |
| Text | `AppText` | Variantes de `textVariants`; respeita a fonte do sistema com limite em títulos |
| Button | `Button` | primary / soft / danger, alvo mínimo 44 pt |
| IconButton | `IconButton` | Círculo de 44 pt; rótulo de acessibilidade obrigatório |
| Card | `Card` | default / verse |
| Screen | `Screen` | Área segura, cabeçalho opcional, rolagem, espaço para a barra de abas |
| Header | `Header` | Marca V (o avatar saiu na D-058: o Perfil é uma aba) |
| SectionHeader | `SectionHeader` | Título de seção como cabeçalho acessível + ação opcional |
| Divider | `Divider` | Linha fina com recuo; oculta de leitores de tela |
| TabBar | `TabBar` | Pílula flutuante do protótipo (D-023); ícones decorativos, rótulos acessíveis |
| EmptyState | `EmptyState` | Com a arte da Lumi (`art`, D-065), a ovelha animada (`mascot`, D-060) ou uma ilustração estática |
| TopBar | `TopBar` | Voltar + título no padrão do cabeçalho nativo (Perfil, D-065) |
| LoadingState | `LoadingState` | Indicador + rótulo, anunciado como ocupado |
| ErrorState | `ErrorState` | Mensagem calma, nova tentativa, detalhe técnico só em desenvolvimento |
| BottomSheet | `BottomSheet` | Etapa 2 (D-029): modal (fundo escurecido, fecha ao tocar fora) ou ancorado sem fundo (o texto continua tocável); alça "Fechar", arrastar para baixo fecha, respeita teclado, área segura e "reduzir movimento" |

Complementares: `TextButton`, `Tile`, `ListGroup` + `ListItem`, `Chip`, `ProgressBar`, `BrandMark` + `BrandLockup`, `Avatar`, `ScreenIntro`, `Toast`, `UpcomingCard` (aviso temporário de etapa, sem simular funcionalidade), `SearchField` (campo ou botão que leva à busca), `SegmentedControl` (grupo de opções acessível como radiogroup), `Mascot` (ovelha vetorial animada, decorativa e oculta dos leitores de tela, D-060).

**Componentes da Bíblia** (`app/src/features/bible/components/`, Etapa 2):

| Componente | Uso |
| --- | --- |
| `VerseItem` | Versículo no leitor: número, texto sem colchetes, grifo como fundo, ícones discretos de favorito e anotação; rótulo acessível com o estado |
| `ChapterGrid` | Grade de capítulos com atual, lidos e visitados (rótulos "Capítulo 3, lido") |
| `AppearanceSheet` | Tamanho, entrelinha e fonte do leitor (D-036), aplicados na hora |
| `PassagePickerSheet` | Livro → capítulo → versículo |
| `VerseActionsPanel` | Cores do grifo (radiogroup), remover grifo, favoritar, copiar, compartilhar, anotar, Diário e anotações do trecho |
| `NoteEditorSheet` · `JournalSheet` | Editor de anotação (exclusão com confirmação) · registro no Diário com citação e reflexão opcional |
| `PassageCard` · `PersonalList` | Item e lista paginada de Favoritos, Grifos, Anotações e Diário, com estados vazio, carregando e erro |
| `HighlightedText` | Resultado de busca com os termos em negrito sobre o amarelo do grifo |

**Componentes do devocional** (`app/src/features/devotional/components/`, Etapa 3):

| Componente | Uso |
| --- | --- |
| `WeekCalendar` | Semana de segunda a domingo: hoje (anel verde), concluído (círculo verde com ✓), em andamento (ponto verde), não iniciado (neutro), futuro (esmaecido e bloqueado). Sem vermelho nem cores de erro para dias sem devocional. Rótulo acessível com dia, "hoje" e estado |
| `StepIndicator` | Palavra · Leitura · Reflexão · Oração com concluída (✓), atual (verde claro) e a fazer |
| `DevotionalCard` | Hero do protótipo no telefone: capa em cima (fundo `imagePlaceholder` se faltar a imagem), título, referência, etapas e "Começar / Continuar meu momento" ou "Rever devocional" |
| `DevotionalSteps` | As quatro etapas e o encerramento (✓ discreto, sem confetes, pontos ou rankings) |
| `JournalNoteBox` | Campo opcional que salva/atualiza um único registro no Diário |

Regra: nenhum componente usa cor ou tamanho literal; tudo vem de `useTheme()`.

## 11. Etapa 3.7 — Refinamento visual da Home (29/11/2026)

Auditoria feita contra o protótipo renderizado no Chrome (360, 390 e 414 dp) e contra o app renderizado no Chrome a partir de uma cópia temporária com `react-native-web` e banco simulado (fora do repositório; só para capturas). Comparação: [`docs/visual/etapa-3.7-home-comparacao.png`](visual/etapa-3.7-home-comparacao.png). **Não substitui a validação no aparelho.**

### Diferenças encontradas

| Problema relatado | Causa | Correção |
| --- | --- | --- |
| Cartão alto, imagem com área vazia, texto sobre a foto com pouco contraste, botão "sobre a imagem" | A capa usava `StyleSheet.absoluteFill` dentro do cartão e passou a ocupar o cartão inteiro | `CoverImage`: a capa fica só no topo, com altura pela proporção da própria imagem (118–176 pt no cartão, 150–220 na Palavra); texto e botão sempre sobre o branco. Cartão ~25–30% mais baixo |
| Calendário desproporcional | Cabeçalho centralizado com mês, círculos de 38 pt com borda em todos os dias, fundo verde na coluna selecionada, ✓ no lugar do número | Faixa compacta: mês à esquerda (com maiúscula só na primeira letra — antes "Novembro De 2026"), setas à direita, inicial do dia, número sempre visível; selecionado = círculo verde; hoje = contorno; concluído = ponto cheio; em andamento = ponto vazado |
| Etapas comprimidas | Pontos com rótulo que quebravam linha | Régua de 4 segmentos de mesma largura com o nome embaixo, sem quebra |
| Pouca personalidade editorial | Título do devocional na mesma família pesada da saudação | Título do devocional e referência de "Continue lendo" em Source Serif 4 SemiBold (`editorialTitle` 27/31, `editorialSubtitle` 22/27); saudação mantém o display sem serifa do protótipo |
| Leitura e jornada como lista de configurações | `ListGroup` genérico | Seções independentes: "Continue lendo" (cartão branco com a referência serifada e "Retomar") e "Sua jornada" (cartão no tom quente `warmTint` do protótipo) |
| Barra de abas pesada, sombra excessiva | `elevation: 6` no Android desenha sombra cinza bem mais forte que a do CSS; fundo ativo ocupando a célula inteira | `elevation` 3 e sombra iOS 0,08; borda fina; itens de 46 pt; fundo ativo só em volta do ícone e do rótulo |
| Data e calendário (revisão do responsável, D-042) | Pedido de remoção após ver o refinamento | Home sem data por extenso e sem calendário semanal; `WeekCalendar` fica sem uso, para a Caminhada |
| Saudação e data ausentes | No código já existiam; não foi possível ver a captura citada (não chegou nesta conversa) | Mantidas, com uma linha complementar baseada no estado real do dia ("Reserve alguns minutos com Deus hoje." / "…em andamento." / "…está guardado.") |
| Engrenagem sobre o logotipo | Botão flutuante de ferramentas do Expo Go (modo de desenvolvimento) | Nada alterado no app |

### Tokens e componentes alterados

- `typography.ts`: + `editorialTitle`, + `editorialSubtitle` (nenhuma variante existente mudou).
- `metrics.ts`: `elevation.tabBar` (Android 6 → 3; iOS opacidade 0,11 → 0,08, deslocamento 5 → 4), `layout.tabBarItemHeight` 50 → 46, `layout.tabBarPadding` 5 → 4.
- Cores, raios e espaçamentos: sem mudança (conferidos com o CSS do protótipo; já eram fiéis).
- Componentes: `TabBar`, `WeekCalendar`, `StepIndicator`, `DevotionalCard`, novo `CoverImage`, novos `ContinueReadingCard` e `JourneyCard` (`HomeSections.tsx`), `WordStep` (capa e título).
- Impacto nas telas da Bíblia: só a barra de abas (mais leve); leitor, busca e listas sem mudança — testes da Etapa 2 aprovados.

## 12. Explorar (Etapa 4)

Referência: telas `explorar`, `plano/n`, `plano/n/m` e `biblia-em-um-ano` do protótipo, capturadas no Chrome a 390 dp. O protótipo não tinha imagens nem categorias visuais para Explorar; foram acrescentadas com recursos existentes.

| Componente | Uso |
| --- | --- |
| `KindBadge` | Selo da categoria (ícone Lucide 1,8 pt em quadrado de raio `tile`) |
| `CategoryGrid` | Quatro categorias em grade 2 × 2 (ícone, nome, quantidade); o nome se ajusta sem cortar a 360 dp |
| `ContentCard` | `.explore-card` do protótipo: rótulo ("Jornada · 3 etapas", "Em andamento · 1 de 7 etapas"), título, descrição e ação em texto (Abrir, Continuar, Retomar, Rever) |
| `FeaturedCard` | Destaque com capa, título serifado (`editorialTitle`), progresso e botão |
| `SaveToggle` | Marcador no cabeçalho (preenchido = salvo) |
| Etapa/lição | Passagem em cartão verde claro (`.card.verse`), explicação em cartão branco com rótulo "Explicação", "Para refletir" como no protótipo |

Identidade das categorias (só tokens existentes): jornadas `warmTint`/`warmIcon`; estudos `brandTint`/`tileIcon`; planos `highlights.blue`/`brandDeep`; devocionais `highlights.lavender`/`brandDeep`. Capas: as 4 imagens aprovadas, reutilizadas (sem imagens novas).

## 13. Diário e Caminhada (Etapa 5)

Referência: tela `diario` do protótipo (título grande, intro, filtros em pílula, cartões de registro, ovelha no estado vazio, botão + flutuante). A Caminhada não existe no protótipo: reutiliza os componentes da Home e de Explorar (títulos de seção serifados, cartão de jornada, `ContentCard`, barras de progresso), sem novos tokens.

| Componente | Uso |
| --- | --- |
| `CategoryTile` | Ícone Lucide da categoria em quadrado de raio `tile`. Sem uso desde a D-061 |
| `JournalEntryCard` | Data, título (quando há), prévia de 2 linhas, passagem e origem em nota. Sem categoria (D-061) |
| `JournalEditor` | Título serifado, área de texto ampla, passagens com validação, aviso "Fica guardado só neste aparelho." Sem escolha de categoria (D-061) |
| `FilterChips` | Ganhou `wrap` (quebra de linha em vez de rolagem) |
| `FloatingActionButton` | Botão + do Diário, acima da barra de abas |
| `WeekSummaryCard` | Período da semana e só as linhas com valor |
| `ActivityCalendar` | Mês com navegação; hoje em anel verde; ponto discreto nos dias com atividade; nunca vermelho |
| `BibleProgressCard` | Total em título serifado, barras AT/NT, capítulos abertos separados dos lidos |
| `ActivityRow` / `ContentRow` | Linha de histórico (ponto, tipo, detalhe, hora) e conteúdo com progresso |

Identidade das categorias do Diário (sem uso na interface desde a D-061; mantida para referência): reflexão `brandTint`/`tileIcon` (pena); oração `highlights.lavender`/`brandDeep` (mãos); versículo `highlights.yellow`/`brandDeep` (livro); gratidão `warmTint`/`warmIcon` (coração); registro livre `segmentedTrack`/`textSecondary` (caneta).

Capturas: `docs/visual/etapa-5-diario-390.png`, `etapa-5-caminhada-390.png`, `etapa-5-360.png`.

## 14. Navegação em 3 abas e aba Perfil (D-058)

Proposta em imagem aprovada antes do código; captura em `docs/visual/navegacao-3-abas.png`.

| Elemento | Componentes e tokens |
| --- | --- |
| Barra de abas | `TabBar` com 3 itens: Início (`House`), Bíblia (`BookOpen`), Perfil (`UserRound`) |
| Cabeçalho | `Header` só com a marca |
| Perfil | `ScreenIntro` "Perfil"; `Card` da conta com `Avatar` e botão `soft` "Entrar" (só visitante) |
| Atalhos do Perfil | `SpaceLink` (local em `(tabs)/perfil.tsx`): cartão `surface`, raio `card`, ícone em quadrado `layout.spaceTileSize` (48) com raio `control`, título `editorialSubtitle`, descrição `textSecondary`. Diário `highlights.lavender`/`brandDeep`; Caminhada `brandTint`/`tileIcon`; Explorar `warmTint`/`warmIcon` (as cores de Explorar já usadas em jornadas) |
| Guardados e conta | `SectionHeader` + `ListGroup`/`ListItem` |
| Diário, Caminhada, Explorar | `Screen withHeader={false} withTabBar={false}` sob o cabeçalho nativo com voltar; `FloatingActionButton aboveTabBar={false}` no Diário |

**Atualização (D-059):** a tela Explorar usa só a barra de salvos, a `CategoryGrid` e o `FeaturedCard`. O `SearchField` e as seções de `ContentCard` saíram desta tela; os `ContentCard` continuam nas listas de cada categoria. Captura: `docs/visual/explorar-simplificado.png`.
