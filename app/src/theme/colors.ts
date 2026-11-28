/**
 * Cores do VERBUM.
 *
 * Origem: prototype/dist/style.css (protótipo aprovado). Cada valor indica a
 * variável ou o seletor CSS de onde foi extraído. O tema escuro é PROPOSTA
 * (D-010) e ainda não deve ser exposto ao usuário.
 */

/** Paleta institucional (valores brutos). Use as cores semânticas nos componentes. */
export const palette = {
  forest700: '#176344', // --green
  forest800: '#133F31', // .mark, onboarding
  forest900: '#173B2B', // .toast
  forest600: '#235A43', // .tile color
  forestHighContrast: '#104D34', // prefers-contrast --green
  mint100: '#E4F2E9', // --tint
  mint200: '#D2E5D8', // .home-verse-actions pressed
  sage100: '#E4EDE0', // .welcome-guest
  sage150: '#E7EEE5', // .journal-mascot
  sage400: '#8FA28F', // .welcome-field border
  sage600: '#526259', // onboarding secondary text
  moss500: '#426754', // .hero-image placeholder
  paper: '#F5F5F7', // --paper
  linen: '#F8F7F3', // main.onboarding
  white: '#FFFFFF', // --surface
  ink: '#17191A', // --ink
  slate600: '#545961', // --dim
  slate500: '#697078', // .chevron
  slate700HighContrast: '#30353A', // prefers-contrast --dim
  gray200: '#DADDE0', // --line
  gray150: '#E7E8EB', // .filter track
  gray250: '#D9DDDA', // nav border
  gray300: '#D1D3CD', // .welcome-google border
  gray500HighContrast: '#73797D', // prefers-contrast --line
  hover: '#F0F3F1', // .list-item:hover
  sand100: '#F4EBDD', // .tile-warm
  sand700: '#775826', // .tile-warm color
  highlight: '#F9E9AA', // .reader-verse.highlighted
  rose100: '#FBE7E5', // .button.danger
  rose700: '#982824', // .button.danger color
  shadowGreen: '#16271D', // nav shadow / backdrop base
} as const;

export type ColorScheme = 'light' | 'dark';

export interface SemanticColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  textPrimary: string;
  textSecondary: string;
  textOnBrand: string;
  textOnBrandDeep: string;
  brand: string;
  brandDeep: string;
  brandTint: string;
  brandTintStrong: string;
  tileIcon: string;
  warmTint: string;
  warmIcon: string;
  separator: string;
  chevron: string;
  segmentedTrack: string;
  segmentedActive: string;
  tabBarBackground: string;
  tabBarBorder: string;
  pressed: string;
  highlight: string;
  /** Fundo do versículo selecionado no leitor. */
  selection: string;
  danger: string;
  dangerTint: string;
  toastBackground: string;
  toastText: string;
  backdrop: string;
  shadow: string;
  focus: string;
  onboardingBackground: string;
  onboardingText: string;
  onboardingTextSecondary: string;
  onboardingSecondaryButton: string;
  onboardingFieldBorder: string;
  onboardingOutline: string;
  mascotBackground: string;
  imagePlaceholder: string;
}

export const lightColors: SemanticColors = {
  background: palette.paper,
  surface: palette.white,
  surfaceMuted: palette.paper,
  textPrimary: palette.ink,
  textSecondary: palette.slate600,
  textOnBrand: palette.white,
  textOnBrandDeep: palette.white,
  brand: palette.forest700,
  brandDeep: palette.forest800,
  brandTint: palette.mint100,
  brandTintStrong: palette.mint200,
  tileIcon: palette.forest600,
  warmTint: palette.sand100,
  warmIcon: palette.sand700,
  separator: palette.gray200,
  chevron: palette.slate500,
  segmentedTrack: palette.gray150,
  segmentedActive: palette.white,
  tabBarBackground: palette.white,
  tabBarBorder: palette.gray250,
  pressed: palette.hover,
  highlight: palette.highlight,
  selection: palette.mint100,
  danger: palette.rose700,
  dangerTint: palette.rose100,
  toastBackground: palette.forest900,
  toastText: palette.white,
  backdrop: 'rgba(22, 39, 29, 0.41)', // #16271d69
  shadow: palette.shadowGreen,
  focus: palette.forest700,
  onboardingBackground: palette.linen,
  onboardingText: palette.forest800,
  onboardingTextSecondary: palette.sage600,
  onboardingSecondaryButton: palette.sage100,
  onboardingFieldBorder: palette.sage400,
  onboardingOutline: palette.gray300,
  mascotBackground: palette.sage150,
  imagePlaceholder: palette.moss500,
};

/** Ajustes de alto contraste do protótipo (@media prefers-contrast: more). */
export const lightHighContrastOverrides: Partial<SemanticColors> = {
  textSecondary: palette.slate700HighContrast,
  separator: palette.gray500HighContrast,
  brand: palette.forestHighContrast,
  focus: palette.forestHighContrast,
};

/** PROPOSTA (D-010) — tema escuro, pendente de aprovação e revisão visual. */
export const darkColors: SemanticColors = {
  background: '#0F1211',
  surface: '#1A1E1C',
  surfaceMuted: '#151917',
  textPrimary: '#ECEFEC',
  textSecondary: '#A3ABA6',
  textOnBrand: '#0F1211',
  textOnBrandDeep: '#ECEFEC',
  brand: '#5FBF8F',
  brandDeep: '#1E3328',
  brandTint: '#1E3328',
  brandTintStrong: '#27402F',
  tileIcon: '#8FD4AE',
  warmTint: '#3A3024',
  warmIcon: '#E2C38E',
  separator: '#2C322F',
  chevron: '#8A928D',
  segmentedTrack: '#232826',
  segmentedActive: '#343B37',
  tabBarBackground: '#1A1E1C',
  tabBarBorder: '#2C322F',
  pressed: '#232826',
  highlight: '#5A4C1C',
  selection: '#1E3328',
  danger: '#F2A29C',
  dangerTint: '#3D1F1D',
  toastBackground: '#E4F2E9',
  toastText: '#133F31',
  backdrop: 'rgba(0, 0, 0, 0.55)',
  shadow: '#000000',
  focus: '#5FBF8F',
  onboardingBackground: '#0F1211',
  onboardingText: '#ECEFEC',
  onboardingTextSecondary: '#A3ABA6',
  onboardingSecondaryButton: '#1E3328',
  onboardingFieldBorder: '#4E5D52',
  onboardingOutline: '#2C322F',
  mascotBackground: '#1E3328',
  imagePlaceholder: '#2A3A31',
};

/** Cores de grifo (D-031). Tons suaves; contraste AA com o texto verificado em teste. */
export const HIGHLIGHT_COLORS = ['yellow', 'green', 'blue', 'pink', 'lavender'] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

export const highlightLabels: Record<HighlightColor, string> = {
  yellow: 'Amarelo',
  green: 'Verde',
  blue: 'Azul',
  pink: 'Rosa',
  lavender: 'Lavanda',
};

export const highlightPalettes: Record<ColorScheme, Record<HighlightColor, string>> = {
  light: {
    yellow: palette.highlight, // #F9E9AA — cor do protótipo
    green: '#D3EDD9',
    blue: '#D3E5F5',
    pink: '#F7D9E3',
    lavender: '#E3DCF4',
  },
  /** PROPOSTA (D-010) */
  dark: {
    yellow: '#5A4C1C',
    green: '#21432C',
    blue: '#1F3A52',
    pink: '#4D2533',
    lavender: '#362D52',
  },
};

export const colorSchemes: Record<ColorScheme, SemanticColors> = {
  light: lightColors,
  dark: darkColors,
};
