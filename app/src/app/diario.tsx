import { useRouter } from 'expo-router';
import { PenLine, Plus } from 'lucide-react-native';
import { View } from 'react-native';

import {
  AppText,
  EmptyState,
  ErrorState,
  FloatingActionButton,
  LoadingState,
  Screen,
  ScreenIntro,
  TextButton,
} from '@/components';
import { editorialDate } from '@/features/devotional/editorialDate';
import { JournalEntryCard } from '@/features/journal/components/JournalEntryCard';
import { draftKey, journalRoutes } from '@/features/journal/navigation';
import { groupEntries } from '@/features/journal/search';
import { useAsyncData } from '@/hooks/useAsyncData';
import { usePagedList } from '@/hooks/usePagedList';
import { useRepositories } from '@/hooks/useRepositories';
import { useTheme } from '@/theme';
/**
 * Diário (Etapa 5): registros reais da identidade, do mais recente ao mais
 * antigo, agrupados por período. Sem categorias, filtros nem busca (D-061).
 */
export default function JournalScreen() {
  const router = useRouter();
  const { spacing } = useTheme();
  const { journal } = useRepositories();
  const meta = useAsyncData(
    async () => ({ total: await journal.count(), draft: await journal.getDraft(draftKey()) }),
    [journal],
  );
  const list = usePagedList((limit, offset) => journal.list(limit, offset), [journal], 30);
  const today = editorialDate();
  const sections = groupEntries(list.items, today);
  const total = meta.data?.total ?? 0;
  const hasDraft = Boolean(meta.data?.draft);

  const fab = (
    <FloatingActionButton
      aboveTabBar={false}
      icon={hasDraft ? PenLine : Plus}
      accessibilityLabel={hasDraft ? 'Retomar rascunho' : 'Escrever novo registro'}
      onPress={() => router.push(journalRoutes.create())}
    />
  );

  const body = () => {
    if (meta.status === 'loading' && !meta.data) return <LoadingState />;
    if (meta.status === 'error' && !meta.data) {
      return (
        <ErrorState
          title="Não foi possível carregar o Diário"
          message="Seus registros continuam guardados. Tente novamente."
          onRetry={meta.reload}
        />
      );
    }
    if (total === 0) {
      return (
        <EmptyState
          mascot="diario"
          title="Seu diário está em branco"
          description="Um lugar para guardar suas orações e o que ficou com você depois da leitura."
          hint={
            hasDraft
              ? 'Toque no lápis para retomar seu rascunho.'
              : 'Toque em + para escrever seu primeiro registro.'
          }
        />
      );
    }
    return (
      <View style={{ gap: spacing.xl }}>
        {list.status === 'error' ? (
          <ErrorState
            title="Não foi possível carregar os registros"
            message="Tente novamente."
            onRetry={list.reload}
          />
        ) : list.status === 'loading' && list.items.length === 0 ? (
          <LoadingState />
        ) : (
          <View style={{ gap: spacing.xl }}>
            {sections.map((s) => (
              <View key={s.key} style={{ gap: spacing.sm + 2 }}>
                <AppText variant="eyebrow" color="textSecondary" accessibilityRole="header">
                  {s.title}
                </AppText>
                {s.entries.map((e) => (
                  <JournalEntryCard
                    key={e.id}
                    entry={e}
                    today={today}
                    onPress={() => router.push(journalRoutes.entry(e.id))}
                  />
                ))}
              </View>
            ))}
            {list.hasMore ? (
              <TextButton label="Mostrar registros anteriores" onPress={list.loadMore} />
            ) : null}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen withHeader={false} withTabBar={false}>
        <ScreenIntro
          title="Diário"
          description="Suas reflexões, orações e versículos, guardados só para você."
        />
        {body()}
        <View style={{ height: 64 }} />
      </Screen>
      {fab}
    </View>
  );
}
