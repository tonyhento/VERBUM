import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { EmptyState, ErrorState, LoadingState, Screen, ScreenIntro } from '@/components';
import { PassageCard } from '@/features/bible/components/PassageCard';
import { bibleRoutes } from '@/features/bible/navigation';
import { formatRange } from '@/features/bible/reference';
import { journalOrigin } from '@/features/devotional/journalOrigin';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { useTheme } from '@/theme';
import { formatDateTime } from '@/utils/dates';

const sheep = require('../../../assets/images/ovelha.webp');

/**
 * Etapa 2: apenas os registros criados a partir da Bíblia (consulta).
 * O Diário completo (oração, texto livre, edição) é da Etapa 4.
 */
export default function JournalScreen() {
  const router = useRouter();
  const { spacing } = useTheme();
  const { journal } = useRepositories();
  const data = useAsyncData(() => journal.list(50, 0), [journal]);
  const entries = data.data ?? [];

  return (
    <Screen>
      <ScreenIntro title="Diário" />
      {data.status === 'loading' ? (
        <LoadingState />
      ) : data.status === 'error' ? (
        <ErrorState title="Não foi possível carregar o Diário" message="Tente novamente." onRetry={data.reload} />
      ) : entries.length === 0 ? (
        <EmptyState
          illustration={sheep}
          title="Seu diário está em branco"
          description="Um lugar para guardar suas orações e o que ficou com você depois da leitura."
          hint="No devocional do dia ou na leitura da Bíblia, você pode guardar reflexões e orações aqui."
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          {entries.map((entry) => {
            const ref = entry.refs[0];
            return (
              <PassageCard
                key={entry.id}
                reference={ref ? formatRange(ref) : 'Registro'}
                text={entry.body || (ref ? `“${ref.quotedText}”` : undefined)}
                meta={`${journalOrigin(entry)} · ${formatDateTime(entry.createdAt)}`}
                onPress={() => router.push(bibleRoutes.journalEntry(entry.id))}
              />
            );
          })}
        </View>
      )}
    </Screen>
  );
}
