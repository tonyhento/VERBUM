import { View } from 'react-native';

import { AppText, Card, Screen, ScreenIntro, UpcomingCard } from '@/components';
import { formatRef } from '@/features/bible/reference';
import { stripEditorialBrackets } from '@/features/bible/verseText';
import { useBibleMeta } from '@/hooks/useBibleMeta';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useTheme } from '@/theme';
import { formatLongDate } from '@/utils/dates';

const SAMPLE = { book: 'JHN', chapter: 3, verse: 16 } as const;

export default function HomeScreen() {
  const displayName = usePreferencesStore((state) => state.displayName);
  const { spacing } = useTheme();
  const { meta, verse, error } = useBibleMeta(SAMPLE);

  return (
    <Screen>
      <ScreenIntro
        eyebrow={formatLongDate(new Date())}
        title={displayName ? `Olá, ${displayName}.` : 'Olá!'}
      />
      <View style={{ gap: spacing.md }}>
        <UpcomingCard
          stage="Etapa 3"
          title="Seu momento com Deus"
          description="Aqui ficarão o devocional do dia, a Palavra do dia, a continuação da leitura e a sua jornada."
        />
        <Card tone="verse">
          <View style={{ gap: spacing.sm }}>
            <AppText variant="eyebrow" color="textSecondary">
              Verificação da fundação
            </AppText>
            {error ? (
              <AppText color="danger">Não foi possível ler a Bíblia neste aparelho.</AppText>
            ) : meta && verse ? (
              <>
                <AppText variant="quote">{stripEditorialBrackets(verse.text)}</AppText>
                <AppText variant="button" color="brand">
                  {formatRef(verse)} · {meta.translationId}
                </AppText>
                <AppText variant="footnote" color="textSecondary">
                  {`${meta.translationName}: ${meta.books} livros · ${meta.chapters.toLocaleString('pt-BR')} capítulos · ${meta.verses.toLocaleString('pt-BR')} versículos, lidos do banco local.`}
                </AppText>
              </>
            ) : (
              <AppText color="textSecondary">Abrindo a Bíblia…</AppText>
            )}
          </View>
        </Card>
      </View>
    </Screen>
  );
}
