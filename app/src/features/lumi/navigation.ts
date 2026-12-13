import type { Href } from 'expo-router';

/** Tela opcional que apresenta a mascote (D-065). */
export const lumiRoute = '/lumi' as Href;

/** Passagem da Lumi: Salmos 119:105 (a Palavra como lâmpada para os pés). */
export const LUMI_PASSAGE = { book: 'PSA', chapter: 119, verse: 105 } as const;
