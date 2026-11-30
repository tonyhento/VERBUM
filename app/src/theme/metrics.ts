import type { ViewStyle } from 'react-native';

/**
 * Espaçamentos, raios, opacidades, elevações, iconografia, movimento e
 * medidas de layout. Valores extraídos de prototype/dist/style.css.
 */

/** Escala de espaçamento (pt). */
export const spacing = {
  xxs: 3,
  xs: 5,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

/** Raios de borda (pt). */
export const radii = {
  verse: 8, // .reader-verse
  tile: 11, // .tile, .mark
  control: 12, // .chapter-grid, campos do perfil, .welcome-mark
  input: 14, // #passage-query
  field: 16, // .welcome-field
  card: 20, // .card, .group
  sheet: 22, // diálogos e hero no telefone
  hero: 26, // .hero (telas largas)
  tabBar: 30, // nav
  pill: 999, // botões
} as const;

/** Opacidades. */
export const opacity = {
  disabled: 0.62, // button:disabled
  pressed: 0.72,
  backdrop: 0.41, // #16271d69
} as const;

type Elevation = Pick<
  ViewStyle,
  'shadowColor' | 'shadowOffset' | 'shadowOpacity' | 'shadowRadius' | 'elevation'
>;

/** Elevações — o protótipo usa sombra apenas na barra de abas, no FAB e no filtro. */
export const elevation = {
  none: {} as Elevation,
  /**
   * nav: 0 5px 24px #16271d1c. No Android, `elevation` desenha uma sombra
   * cinza bem mais pesada que a do CSS; 3 aproxima o protótipo (Etapa 3.7).
   */
  tabBar: {
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  /** .journal-add: 0 6px 18px #183f322d */
  fab: {
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 9,
    elevation: 5,
  },
  /** .filter [aria-pressed=true]: 0 1px 3px #0002 */
  segment: {
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.13,
    shadowRadius: 1.5,
    elevation: 1,
  },
} satisfies Record<string, Elevation>;

/** Iconografia — traço fino arredondado (Lucide, D-013). */
export const iconography = {
  size: 22, // .icon
  sizeLarge: 28, // .journal-add .icon
  sizeSmall: 18,
  strokeWidth: 1.7,
  strokeWidthActive: 2.35, // nav ativo
} as const;

/**
 * Movimento — durações curtas e funcionais, curvas no formato cubic-bezier
 * (x1, y1, x2, y2) para uso com `Easing.bezier(...)` do React Native.
 * Quando "Reduzir movimento" estiver ativo, use apenas `fade` com `fast`.
 */
export const motion = {
  fast: 150, // mudança de cor/estado (grifo, seleção)
  base: 250, // entrada de folhas e diálogos
  slow: 350, // transições maiores
  toastDuration: 2500, // app.js message()
  easing: {
    /** Padrão: começa rápido e assenta suave. */
    standard: [0.2, 0, 0, 1],
    /** Entrada de elementos na tela. */
    decelerate: [0, 0, 0, 1],
    /** Saída de elementos da tela. */
    accelerate: [0.3, 0, 1, 1],
    /** Mudanças de opacidade. */
    fade: [0.4, 0, 0.2, 1],
  },
} as const;

export type EasingCurve = (typeof motion.easing)[keyof typeof motion.easing];

/** Medidas de layout recorrentes. */
export const layout = {
  screenPadding: 18, // main: clamp(18px,5vw,48px)
  screenPaddingTop: 14, // main (≤ 640px)
  readingMaxWidth: 680, // .content, .reading
  contentMaxWidth: 1016, // main
  touchTarget: 44, // botões e ícones
  headerMinHeight: 57, // header (69px − 12px de respiro)
  brandMarkSize: 37, // .mark
  welcomeMarkSize: 54, // .welcome-mark (contorno, boas-vindas)
  avatarSize: 44, // .avatar
  tileSize: 40, // .tile
  spaceTileSize: 48, // atalhos grandes do Perfil (Diário, Caminhada, Explorar)
  listItemMinHeight: 70, // .list-item
  tabBarMaxWidth: 470, // nav
  tabBarSideInset: 10, // calc(100% - 20px)
  tabBarBottomGap: 12, // bottom: 12px + safe area
  tabBarItemHeight: 46, // nav button (50 no protótipo; 46 no app, Etapa 3.7)
  tabBarPadding: 4,
  /** Espaço reservado no fim do conteúdo para não ficar sob a barra de abas. */
  tabBarClearance: 112, // main padding-bottom
  progressHeight: 9,
  fabSize: 58,
} as const;
