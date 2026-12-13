import { View } from 'react-native';

import { AppText, Card, Screen } from '@/components';
import { ReaderAppearanceControls } from '@/features/bible/components/ReaderAppearanceControls';
import { useReaderAppearance } from '@/features/bible/useReaderAppearance';
import { displayVerseText } from '@/features/bible/verseText';
import { LUMI_PASSAGE } from '@/features/lumi/navigation';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { useTheme } from '@/theme';

/**
 * Leitura (D-036, D-067): os mesmos ajustes do botão Aa do leitor, com uma
 * prévia real (Salmos 119:105, lido do banco da Bíblia) que muda na hora.
 */
export default function ReadingSettingsScreen() {
  const { spacing } = useTheme();
  const { bible } = useRepositories();
  const appearance = useReaderAppearance();
  const preview = useAsyncData(() => bible.getVerse(LUMI_PASSAGE), [bible]);

  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={{ gap: spacing.xl }}>
        <Card style={{ gap: spacing.sm }} accessibilityLabel="Prévia do texto bíblico">
          <AppText variant="eyebrow" color="textSecondary">
            Prévia · Salmos 119:105
          </AppText>
          <AppText
            style={{
              fontSize: appearance.fontSize,
              lineHeight: Math.round(appearance.fontSize * appearance.lineHeight),
              fontFamily: appearance.fontFamily,
            }}
          >
            {preview.data ? displayVerseText(preview.data.text) : ' '}
          </AppText>
        </Card>
        <ReaderAppearanceControls />
        <AppText variant="footnote" color="textSecondary">
          Vale para o leitor da Bíblia e o devocional. No leitor, o botão Aa abre os mesmos ajustes.
        </AppText>
      </View>
    </Screen>
  );
}
