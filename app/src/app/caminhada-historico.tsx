import { Stack, useRouter } from 'expo-router';
import { View } from 'react-native';

import { AppText, EmptyState, ErrorState, LoadingState, Screen, TextButton } from '@/components';
import { describeActivity } from '@/features/progress/describe';
import { ActivityRow } from '@/features/progress/components/WalkSections';
import { usePagedList } from '@/hooks/usePagedList';
import { useRepositories } from '@/hooks/useRepositories';
import { useTheme } from '@/theme';

/** Histórico completo (5.6), paginado; registros do Diário aparecem sem o texto. */
export default function HistoryScreen() {
  const router = useRouter();
  const { spacing } = useTheme();
  const { progress } = useRepositories();
  const list = usePagedList((limit, offset) => progress.history(limit, offset), [progress], 40);

  return (
    <Screen withHeader={false} withTabBar={false}>
      <Stack.Screen options={{ title: 'Histórico' }} />
      {list.status === 'loading' && list.items.length === 0 ? (
        <LoadingState />
      ) : list.status === 'error' && list.items.length === 0 ? (
        <ErrorState title="Não foi possível carregar o histórico" message="Tente novamente." onRetry={list.reload} />
      ) : list.items.length === 0 ? (
        <EmptyState title="Nada por aqui ainda" description="Leituras concluídas, devocionais e registros do Diário aparecem aqui." />
      ) : (
        <View style={{ gap: spacing.xs }}>
          <AppText color="textSecondary" style={{ marginBottom: spacing.sm }}>
            O que você concluiu e registrou, do mais recente ao mais antigo. O texto do Diário só aparece ao abrir o registro.
          </AppText>
          {list.items.map((e) => (
            <ActivityRow
              key={`${e.type}-${e.id}`}
              event={e}
              onOpen={() => {
                const href = describeActivity(e).href;
                if (href) router.push(href);
              }}
            />
          ))}
          {list.hasMore ? <TextButton label="Mostrar mais" onPress={list.loadMore} /> : null}
        </View>
      )}
    </Screen>
  );
}
