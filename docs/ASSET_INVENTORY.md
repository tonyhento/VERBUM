# VERBUM — Inventário de recursos visuais e de conteúdo

**Atualizado em:** 30/11/2026 · Regra: nenhum recurso vai para uma versão publicada com status diferente de **Verificado**.

Status possíveis: `Verificado` (origem e licença confirmadas) · `Pendente de verificação` (em uso no desenvolvimento, bloqueia publicação) · `Provisório` (substituição prevista).

## 1. Imagens aprovadas do protótipo

As cinco imagens foram copiadas **sem alteração** de `prototype/dist/` para `app/assets/images/` (o SHA-256 das cópias é idêntico ao dos originais). Nenhuma imagem nova foi criada ou substituída.

| Nome | Localização no app | Original | Dimensões / tamanho | SHA-256 (início) | Finalidade | Origem | Licença / autorização | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `ovelha.webp` | `app/assets/images/` | `prototype/dist/` | 420×420 · 19 KB | `1d2376af2f92ee04` | Referência de estilo da ovelha animada (D-060). Desde 30/11/2026 não aparece em nenhuma tela: o Diário vazio usa a pose vetorial `diario` | Não documentada | Não documentada | **Pendente de verificação** |
| `lumi-diario.png` | `app/assets/images/lumi/` | Arte enviada pelo responsável: `Cordeirinho com Bíblia Verde.png`, recortada na borda da esfera | 512×512 · 307 KB | `8776ba0c2e5a528d` | Estado vazio do Diário e tela Conheça a Lumi (D-065) | Arte final aprovada pelo responsável (11/12/2026) | Não documentada | **Pendente de verificação** |
| `lumi-favoritos.png` | `app/assets/images/lumi/` | Arte enviada pelo responsável: `Cordeirinho abraçando coração vermelho.png`, recortada na borda da esfera | 512×512 · 291 KB | `a6c5b7cbc9a3a157` | Estado vazio de Favoritos (D-065) | Arte final aprovada pelo responsável (11/12/2026) | Não documentada | **Pendente de verificação** |
| `lumi-anotacoes.png` | `app/assets/images/lumi/` | Arte enviada pelo responsável: `Ovelhinha Escrevendo em Caderno.png`, recortada na borda da esfera | 512×512 · 290 KB | `f0fa1c73f3699f05` | Estado vazio de Anotações (D-065) | Arte final aprovada pelo responsável (11/12/2026) | Não documentada | **Pendente de verificação** |
| `lumi-grifos.png` | `app/assets/images/lumi/` | Arte enviada pelo responsável: `Cordeirinho Destaca a Bíblia.png`, recortada na borda da esfera | 512×512 · 307 KB | `f8cdbc8aa3e5b9ee` | Estado vazio de Grifos (D-065) | Arte final aprovada pelo responsável (11/12/2026) | Não documentada | **Pendente de verificação** |

Distribuição das capas (Etapa 3, D-041): definida por devocional em `app/src/content/devotionals.json` (campo `cover`) e conferida por teste — nenhuma capa se repete em dias seguidos, inclusive do 30 para o 1. Nenhuma imagem nova foi baixada ou criada.

Explorar (Etapa 4): as mesmas imagens servem de capa para jornadas, estudos e o plano anual (definidas em `explore.json` e `plan-biblia-em-um-ano.json`); nenhuma imagem nova.

Ação necessária: informar como cada imagem foi obtida (criação própria, gerada por ferramenta, banco de imagens, contratação) e os termos que permitem distribuí-la num app público. Até lá, as imagens podem ser usadas no desenvolvimento, mas bloqueiam a publicação.

### Ovelha vetorial animada (D-060)

| Nome | Localização | Finalidade | Origem | Licença / autorização | Status |
| --- | --- | --- | --- | --- | --- |
| 27 camadas SVG das 7 poses (`<pose>--<camada>.svg`) | `app/assets/mascot/` → `src/components/mascot/layers.ts` (`npm run build:mascot`) | Ovelha dos estados vazios: Diário, busca, Salvos, Favoritos, Grifos, Anotações; poses de reserva para onboarding, Caminhada, offline e conclusão | Desenho vetorial próprio, feito em 30/11/2026 a partir do estilo e das cores da `ovelha.webp`. Não é gerado por IA nem cópia de terceiros | Criação do projeto | **Pendente de verificação.** O desenho é próprio, mas reproduz a personagem da `ovelha.webp`, cuja origem ainda não foi informada. Fica verificado junto com ela |

## 2. Identidade

| Nome | Localização | Finalidade | Origem | Licença | Status |
| --- | --- | --- | --- | --- | --- |
| Símbolo V (`BrandMark`) | `app/src/components/BrandMark.tsx` | Marca no cabeçalho, abertura e entrada | Reprodução do símbolo CSS do protótipo com Source Serif 4 | Criação do projeto | **Provisório** — falta o logotipo vetorial oficial |
| `icon.png` (1024×1024) | `app/assets/` | Ícone do app | Gerado na Etapa 1 a partir do símbolo V | Criação do projeto | **Provisório** |
| `android-icon-foreground/background/monochrome.png` | `app/assets/` | Ícone adaptativo Android | Idem | Criação do projeto | **Provisório** |
| `splash-icon.png`, `favicon.png` | `app/assets/` | Abertura / web | Idem | Criação do projeto | **Provisório** |

## 3. Fontes e ícones

| Nome | Localização | Finalidade | Origem | Licença | Status |
| --- | --- | --- | --- | --- | --- |
| Source Serif 4 (400, 400 itálico, 600, 700) | `@expo-google-fonts/source-serif-4` | Texto bíblico e títulos editoriais (D-009) | Adobe / The Source Serif 4 Project Authors | SIL Open Font License 1.1 | Verificado (incluir aviso nos créditos) |
| Lucide | `lucide-react-native` | Ícones da interface (D-013) | Lucide Contributors | ISC | Verificado (incluir aviso nos créditos) |

## 4. Conteúdo

| Nome | Localização | Finalidade | Origem | Licença | Status |
| --- | --- | --- | --- | --- | --- |
| Bíblia Livre, fev/2018 | `prototype/dist/bible.js` → `app/assets/db/bible-blivre-2018.db` | Texto bíblico | eBible.org (`porbr2018`) | CC BY — versão a confirmar (D-019) | **Pendente**: licença (D-019) e comparação integral com a fonte oficial (D-003) |
| Errata do VERBUM | `app/scripts/data/errata-blivre-2018.json` | Correções auditáveis | Projeto VERBUM | Obra derivada sob a licença da BLIVRE | Aprovada provisoriamente (D-018) |
| Devocionais (30) | `prototype/dist/devotionals.js` → `app/src/content/devotionals.json` (gerado por `scripts/build-devotionals.mjs`, SHA-256 da origem registrado) | Devocional diário | Adaptação própria de C. H. Spurgeon, *Morning and Evening* (domínio público; fonte CCEL citada) | Texto próprio | Pendente de revisão editorial; orações, introduções, perguntas e curadoria dos trechos ainda não existem (D-020, D-038, D-039) |

O relatório técnico do banco bíblico está em `app/scripts/reports/bible-validation-report.md`.

## Ilustrações do site no celular (31/12/2026)

Série original do VERBUM, desenhada por código para o projeto (`arte/base.py` e `arte/cenas.py`), sem usar nem copiar imagens de terceiros. Para refazer: `python arte/cenas.py`.

| Cena | Arquivos em `site/assets/img/` | Ideia |
| --- | --- | --- |
| Caminho ao amanhecer | `leque-inicio`, `topo-inicio` | Começo do dia |
| Leitura sob a oliveira | `leque-manha`, `topo-manha` | Devocional da manhã |
| Ovelhas junto a águas quietas | `leque-meio-dia`, `topo-meio-dia` | Salmos 23:2 |
| Caminho de Emaús | `leque-tarde`, `topo-tarde` | Lucas 24:13-32 |
| Lamparina à janela | `leque-noite`, `topo-noite` | Salmos 119:105 |
| Livro aberto e ramo de oliveira | `livro-aberto` | Privacidade |
| Porta aberta | `porta` | Convite final |

## Capas do app (31/12/2026, D-074)

Mesma série original, em `app/assets/images/capas/`: `sepulcro`, `trigo`, `videira`, `aves`, `caminho`, `oliveira`, `ovelhas`, `emaus`, `lamparina`, `livro` e `porta`. Substituem as quatro fotos do protótipo, que tinham origem não documentada. No site de computador, `paisagem.webp` substitui `vale.webp`.
