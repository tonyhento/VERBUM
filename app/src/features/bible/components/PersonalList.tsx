import type { ReactElement } from 'react';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState, ErrorState, LoadingState } from '@/components';
import type { LumiArt } from '@/components/lumiArt';
import type { PagedList } from '@/hooks/usePagedList';
import { useTheme } from '@/theme';

export interface PersonalListProps<T> {
  list: PagedList<T>;
  keyOf: (item: T) => string;
  renderItem: (item: T) => ReactElement;
  emptyTitle: string;
  emptyDescription: string;
  /** Ilustração da Lumi do estado vazio (D-065). */
  emptyArt: LumiArt;
  footer?: ReactElement | null;
}

/** Lista paginada com estados de carregamento, vazio e erro. */
export function PersonalList<T>({ list, keyOf, renderItem, emptyTitle, emptyDescription, emptyArt, footer }: PersonalListProps<T>) {
  const { colors, layout, spacing } = useTheme();
  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      {list.status === 'loading' && list.items.length === 0 ? (
        <LoadingState />
      ) : list.status === 'error' && list.items.length === 0 ? (
        <ErrorState
          title="Não foi possível carregar"
          message="Seus dados continuam guardados no aparelho. Tente novamente."
          detail={list.error?.message}
          onRetry={list.reload}
        />
      ) : (
        <FlatList
          data={list.items}
          keyExtractor={keyOf}
          renderItem={({ item }) => renderItem(item)}
          onEndReached={list.loadMore}
          onEndReachedThreshold={0.5}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
          contentContainerStyle={{
            padding: layout.screenPadding,
            paddingBottom: spacing.huge,
            maxWidth: layout.readingMaxWidth,
            width: '100%',
            alignSelf: 'center',
            flexGrow: 1,
          }}
          ListEmptyComponent={
            <EmptyState art={emptyArt} title={emptyTitle} description={emptyDescription} />
          }
          ListFooterComponent={footer ?? undefined}
        />
      )}
    </SafeAreaView>
  );
}
