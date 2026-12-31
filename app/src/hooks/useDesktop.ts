import { Platform, useWindowDimensions } from 'react-native';

/** Largura a partir da qual a versão web usa o layout de computador (D-073). */
export const DESKTOP_MIN_WIDTH = 1000;

/**
 * Navegador em tela larga? No app do Android é sempre falso: as telas aprovadas para o
 * celular não mudam, nem em tablet.
 */
export function useDesktop(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP_MIN_WIDTH;
}
