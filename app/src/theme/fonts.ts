import { SourceSerif4_400Regular } from '@expo-google-fonts/source-serif-4/400Regular';
import { SourceSerif4_400Regular_Italic } from '@expo-google-fonts/source-serif-4/400Regular_Italic';
import { SourceSerif4_600SemiBold } from '@expo-google-fonts/source-serif-4/600SemiBold';
import { SourceSerif4_700Bold } from '@expo-google-fonts/source-serif-4/700Bold';

import { fontFamilies } from './typography';

/**
 * Fontes carregadas com expo-font. Somente os pesos usados são incluídos
 * no pacote do app (D-022). Licença: SIL Open Font License 1.1.
 */
export const appFonts = {
  [fontFamilies.serifRegular]: SourceSerif4_400Regular,
  [fontFamilies.serifItalic]: SourceSerif4_400Regular_Italic,
  [fontFamilies.serifSemiBold]: SourceSerif4_600SemiBold,
  [fontFamilies.serifBold]: SourceSerif4_700Bold,
};
