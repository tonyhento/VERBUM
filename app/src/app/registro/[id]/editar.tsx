import { Stack, useLocalSearchParams } from 'expo-router';

import { EmptyState, ErrorState, LoadingState, Screen } from '@/components';
import { JournalEditor } from '@/features/journal/components/JournalEditor';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';

/** Edição de um registro do Diário (5.3). */
export default function EditJournalEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { journal } = useRepositories();
  // Carrega uma vez: recarregar no foco apagaria o que está sendo escrito.
  const data = useAsyncData(() => journal.get(String(id)), [journal, id], { reloadOnFocus: false });
  return (
    <>
      <Stack.Screen options={{ title: 'Editar registro' }} />
      {data.status === 'loading' && !data.data ? (
        <LoadingState />
      ) : data.status === 'error' && !data.data ? (
        <ErrorState title="Não foi possível abrir o registro" message="Tente novamente." onRetry={data.reload} />
      ) : !data.data ? (
        <Screen withHeader={false} withTabBar={false}>
          <EmptyState title="Registro não encontrado" description="Ele pode ter sido excluído." />
        </Screen>
      ) : (
        <JournalEditor key={data.data.id} entry={data.data} />
      )}
    </>
  );
}
