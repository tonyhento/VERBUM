import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';

import { AppText, Button, Card, EmptyState, ErrorState, LoadingState, Screen } from '@/components';
import { readerHref } from '@/features/bible/navigation';
import { formatRange } from '@/features/bible/reference';
import { journalOrigin } from '@/features/devotional/journalOrigin';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { useTheme } from '@/theme';
import { formatDateTime } from '@/utils/dates';

const EDITIONS: Record<string, string> = { 'BLIVRE-2018': 'Bíblia Livre (BLIVRE), 2018' };

/** Consulta de um registro do Diário criado a partir da Bíblia. */
export default function JournalEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { spacing } = useTheme();
  const { journal } = useRepositories();
  const data = useAsyncData(() => journal.get(String(id)), [journal, id]);

  return (
    <>
      <Stack.Screen options={{ title: 'Registro' }} />
      {data.status === 'loading' ? (
        <LoadingState />
      ) : data.status === 'error' ? (
        <ErrorState title="Não foi possível abrir o registro" message="Tente novamente." onRetry={data.reload} />
      ) : !data.data ? (
        <Screen>
          <EmptyState title="Registro não encontrado" description="Ele pode ter sido removido ou pertencer a outra conta." />
        </Screen>
      ) : (
        <Screen>
          <View style={{ gap: spacing.lg }}>
            <AppText variant="footnote" color="textSecondary">
              {journalOrigin(data.data)} · {formatDateTime(data.data.createdAt)}
            </AppText>
            {data.data.refs.map((ref) => (
              <Card key={`${ref.book}.${ref.chapter}.${ref.verseStart}`}>
                <View style={{ gap: spacing.sm }}>
                  <AppText variant="passage">“{ref.quotedText}”</AppText>
                  <AppText variant="bodyStrong" color="brand">
                    {formatRange(ref)}
                  </AppText>
                  <AppText variant="footnote" color="textSecondary">
                    {EDITIONS[ref.translationId] ?? ref.translationId}
                  </AppText>
                </View>
              </Card>
            ))}
            {data.data.body ? (
              <View style={{ gap: spacing.xs }}>
                <AppText variant="section" accessibilityRole="header">
                  {data.data.kind === 'prayer' ? 'Oração' : 'Reflexão'}
                </AppText>
                <AppText>{data.data.body}</AppText>
              </View>
            ) : (
              <AppText color="textSecondary">Sem reflexão escrita.</AppText>
            )}
            {data.data.refs[0] ? (
              <Button
                label="Abrir na Bíblia"
                variant="soft"
                onPress={() => {
                  const ref = data.data?.refs[0];
                  if (ref) router.push(readerHref(ref.book, ref.chapter, ref.verseStart));
                }}
              />
            ) : null}
          </View>
        </Screen>
      )}
    </>
  );
}
