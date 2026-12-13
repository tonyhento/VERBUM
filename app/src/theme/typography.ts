import type { TextStyle } from 'react-native';

/**
 * Tipografia do VERBUM (D-009 aprovada).
 * - Interface: fonte do sistema (SF Pro no iOS, Roboto no Android).
 * - Texto bíblico e títulos editoriais: Source Serif 4 (SIL OFL 1.1).
 *
 * Tamanhos extraídos do CSS do protótipo para a largura de um telefone
 * (o limite mínimo de cada clamp()). Pesos CSS foram aproximados para os
 * pesos disponíveis no nativo: 650 → 600, 680–710 → 700, 760 → 800.
 */

/** Nomes registrados no expo-font (ver src/theme/fonts.ts). */
export const fontFamilies = {
  system: undefined,
  serifRegular: 'SourceSerif4-Regular',
  serifItalic: 'SourceSerif4-Italic',
  serifSemiBold: 'SourceSerif4-SemiBold',
  serifBold: 'SourceSerif4-Bold',
} as const;

type Variant = Pick<
  TextStyle,
  'fontFamily' | 'fontSize' | 'lineHeight' | 'fontWeight' | 'letterSpacing' | 'fontStyle'
>;

const em = (size: number, value: number) => Math.round(size * value * 100) / 100;

export const textVariants = {
  /** h1 das telas — clamp(2.2rem,5vw,3.5rem), 760, −0.049em */
  display: { fontSize: 35, lineHeight: 37, fontWeight: '800', letterSpacing: em(35, -0.049) },
  /** Título do devocional na Home — clamp(1.875rem,4vw,3rem), 760, −0.046em */
  hero: { fontSize: 30, lineHeight: 32, fontWeight: '800', letterSpacing: em(30, -0.046) },
  /** Título editorial do devocional (Etapa 3.7) — Source Serif 4 SemiBold */
  editorialTitle: {
    fontFamily: fontFamilies.serifSemiBold,
    fontSize: 27,
    lineHeight: 31,
    letterSpacing: em(27, -0.012),
  },
  /** Referência em destaque (Continue lendo) — Source Serif 4 SemiBold */
  editorialSubtitle: { fontFamily: fontFamilies.serifSemiBold, fontSize: 22, lineHeight: 27 },
  /** Título do cabeçalho das telas (mesmo do cabeçalho nativo da pilha no Android) */
  headerTitle: { fontSize: 20, lineHeight: 24, fontWeight: '500' },
  /** Amostra "Aa" na escolha de fonte (Configurações → Leitura) */
  fontSample: { fontSize: 28, lineHeight: 34, fontWeight: '400' },
  /** Títulos de seção — 1.3125rem, −0.029em */
  section: { fontSize: 21, lineHeight: 25, fontWeight: '700', letterSpacing: em(21, -0.029) },
  /** Títulos de cartão — 1.3125rem, 710, line-height 1.17, −0.025em */
  title: { fontSize: 21, lineHeight: 25, fontWeight: '700', letterSpacing: em(21, -0.025) },
  /** Texto corrido — 1rem, line-height 1.55 */
  body: { fontSize: 16, lineHeight: 25, fontWeight: '400' },
  /** Item de lista em destaque — .list-copy strong, 690 */
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  /** Botões — .9375rem, 680 */
  button: { fontSize: 15, lineHeight: 20, fontWeight: '700' },
  /** Eyebrow / rótulos — .875rem, 650 */
  eyebrow: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
  /** Legendas e textos auxiliares — .875rem */
  footnote: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  /** Chips — .8125rem, 680 */
  caption: { fontSize: 13, lineHeight: 16, fontWeight: '700' },
  /** Marca "VERBUM" no cabeçalho — .8125rem, 760, tracking .15em */
  brand: { fontSize: 13, lineHeight: 16, fontWeight: '800', letterSpacing: em(13, 0.15) },
  /** Rótulos da barra de abas — clamp(.625rem,2.7vw,.75rem) */
  tabLabel: { fontSize: 10.5, lineHeight: 13, fontWeight: '500' },
  /** Texto bíblico — padrão 22px, line-height 1.7 (ajustável 18–32) */
  scripture: { fontFamily: fontFamilies.serifRegular, fontSize: 22, lineHeight: 37 },
  /** Título do capítulo no leitor — clamp(1.9rem,6vw,2.65rem), 700 */
  scriptureHeading: { fontFamily: fontFamilies.serifBold, fontSize: 30, lineHeight: 35 },
  /** Número do versículo — 700 .75rem system-ui */
  verseNumber: { fontSize: 12, lineHeight: 12, fontWeight: '700' },
  /** Palavra do dia — clamp(1.4rem,3vw,1.95rem)/1.2 serif */
  quote: { fontFamily: fontFamilies.serifRegular, fontSize: 22, lineHeight: 27 },
  /** Passagens em leituras e diálogos — 1.125rem/1.5 serif */
  passage: { fontFamily: fontFamilies.serifRegular, fontSize: 18, lineHeight: 27 },
  /** Título do onboarding — clamp(1.9rem,8vw,2.45rem)/1.14 serif 400 */
  welcomeTitle: { fontFamily: fontFamilies.serifRegular, fontSize: 31, lineHeight: 35 },
  /** Marca no onboarding — 700 .875rem serif, tracking .42em */
  welcomeBrand: {
    fontFamily: fontFamilies.serifBold,
    fontSize: 14,
    lineHeight: 17,
    letterSpacing: em(14, 0.42),
  },
  /** V do símbolo em contorno na boas-vindas — 400 2.125rem serif (.welcome-mark) */
  welcomeMark: { fontFamily: fontFamilies.serifRegular, fontSize: 34, lineHeight: 40 },
  /** Letra V do símbolo — serif */
  brandMark: { fontFamily: fontFamilies.serifRegular, fontSize: 27, lineHeight: 32 },
} satisfies Record<string, Variant>;

export type TextVariant = keyof typeof textVariants;

/** Limites do ajuste de fonte do leitor (protótipo: 18–32 px, passo 2). */
export const readerFontSize = {
  min: 18,
  max: 32,
  step: 2,
  default: 22,
  lineHeightRatio: 1.7,
} as const;

/** Entrelinha do leitor (D-036). */
export const READER_LINE_HEIGHTS = { compact: 1.5, regular: 1.7, relaxed: 1.9 } as const;
export type ReaderLineHeight = keyof typeof READER_LINE_HEIGHTS;

/** Fonte do leitor (D-036): Source Serif 4 ou fonte do sistema. */
export type ReaderFontFamily = 'serif' | 'sans';
