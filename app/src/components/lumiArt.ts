import type { ImageSourcePropType } from 'react-native';

/**
 * Ilustrações estáticas da Lumi (D-065). Cada PNG já traz a esfera verde-clara
 * de fundo, recortada na borda da esfera para todas terem o mesmo tamanho.
 * Originais: ver docs/ASSET_INVENTORY.md.
 */
export type LumiArt = 'diario' | 'favoritos' | 'anotacoes' | 'grifos';

export const LUMI_ART: Record<LumiArt, ImageSourcePropType> = {
  diario: require('../../assets/images/lumi/lumi-diario.png'),
  favoritos: require('../../assets/images/lumi/lumi-favoritos.png'),
  anotacoes: require('../../assets/images/lumi/lumi-anotacoes.png'),
  grifos: require('../../assets/images/lumi/lumi-grifos.png'),
};
