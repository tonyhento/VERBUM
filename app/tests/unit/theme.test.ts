import {
  buildTheme,
  darkColors,
  HIGHLIGHT_COLORS,
  highlightPalettes,
  lightColors,
  resolveScheme,
  type SemanticColors,
} from '@/theme';

function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Pares de texto/fundo usados na interface. AA exige 4,5:1 para texto normal. */
const pairs: [keyof SemanticColors, keyof SemanticColors][] = [
  ['textPrimary', 'background'],
  ['textPrimary', 'surface'],
  ['textSecondary', 'background'],
  ['textSecondary', 'surface'],
  ['textSecondary', 'brandTint'],
  ['textOnBrand', 'brand'],
  ['brand', 'surface'],
  ['brand', 'brandTint'],
  ['brand', 'background'],
  ['textPrimary', 'highlight'],
  ['danger', 'dangerTint'],
  ['toastText', 'toastBackground'],
  ['textOnBrandDeep', 'brandDeep'],
  ['warmIcon', 'warmTint'],
];

describe.each([
  ['claro (aprovado)', lightColors],
  ['escuro (proposta D-010)', darkColors],
])('contraste do tema %s', (_name, colors) => {
  it.each(pairs)('%s sobre %s atinge AA (4,5:1)', (fg, bg) => {
    expect(contrast(colors[fg], colors[bg])).toBeGreaterThanOrEqual(4.5);
  });
});

describe.each([
  ['claro', lightColors, highlightPalettes.light],
  ['escuro (proposta D-010)', darkColors, highlightPalettes.dark],
] as const)('grifos no tema %s (D-031)', (_name, colors, palette) => {
  it.each(HIGHLIGHT_COLORS)('texto sobre grifo %s atinge AA', (color) => {
    expect(contrast(colors.textPrimary, palette[color])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(HIGHLIGHT_COLORS)('ícone sobre o tom %s fica visível (planos, devocionais)', (color) => {
    expect(contrast(colors.highlightInk, palette[color])).toBeGreaterThanOrEqual(4.5);
  });

  it('as cinco cores são distintas', () => {
    expect(new Set(Object.values(palette)).size).toBe(5);
  });
});

describe('tema', () => {
  it('usa o claro por padrão e só segue o sistema quando pedido', () => {
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', null)).toBe('light');
  });

  it('preserva as cores institucionais do protótipo', () => {
    const theme = buildTheme('light');
    expect(theme.colors.brand).toBe('#176344');
    expect(theme.colors.background).toBe('#F5F5F7');
    expect(theme.colors.brandDeep).toBe('#133F31');
    expect(theme.layout.touchTarget).toBeGreaterThanOrEqual(44);
  });
});
