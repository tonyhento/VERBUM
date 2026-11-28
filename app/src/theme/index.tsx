import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import {
  colorSchemes,
  highlightPalettes,
  type ColorScheme,
  type HighlightColor,
  type SemanticColors,
} from './colors';
import { elevation, iconography, layout, motion, opacity, radii, spacing } from './metrics';
import { fontFamilies, readerFontSize, textVariants } from './typography';

export * from './colors';
export * from './metrics';
export * from './typography';

/** Preferência de tema escolhida pelo usuário (PER-03). */
export type ThemePreference = 'light' | 'dark' | 'system';

export interface Theme {
  scheme: ColorScheme;
  colors: SemanticColors;
  highlights: Record<HighlightColor, string>;
  text: typeof textVariants;
  fonts: typeof fontFamilies;
  spacing: typeof spacing;
  radii: typeof radii;
  opacity: typeof opacity;
  elevation: typeof elevation;
  icons: typeof iconography;
  motion: typeof motion;
  layout: typeof layout;
  reader: typeof readerFontSize;
}

export function buildTheme(scheme: ColorScheme): Theme {
  return {
    scheme,
    colors: colorSchemes[scheme],
    highlights: highlightPalettes[scheme],
    text: textVariants,
    fonts: fontFamilies,
    spacing,
    radii,
    opacity,
    elevation,
    icons: iconography,
    motion,
    layout,
    reader: readerFontSize,
  };
}

export function resolveScheme(
  preference: ThemePreference,
  system: ColorScheme | null | undefined,
): ColorScheme {
  if (preference === 'system') return system === 'dark' ? 'dark' : 'light';
  return preference;
}

const ThemeContext = createContext<Theme>(buildTheme('light'));

export function ThemeProvider({
  preference,
  children,
}: {
  preference: ThemePreference;
  children: ReactNode;
}) {
  const system = useColorScheme();
  const scheme = resolveScheme(preference, system);
  const theme = useMemo(() => buildTheme(scheme), [scheme]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
