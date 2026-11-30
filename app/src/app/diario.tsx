import { useRouter } from 'expo-router';
import { PenLine, Plus } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import {
  AppText,
  EmptyState,
  ErrorState,
  FilterChips,
  FloatingActionButton,
  LoadingState,
  Screen,
  ScreenIntro,
  SearchField,
  TextButton,
} from '@/components';
import { editorialDate } from '@/features/devotional/editorialDate';
import { CATEGORY_LABEL, JOURNAL_CATEGORIES } from '@/features/journal/categories';
import { JournalEntryCard } from '@/features/journal/components/JournalEntryCard';
import { draftKey, journalRoutes } from '@/features/journal/navigation';
import { buildJournalSearch, groupEntries } from '@/features/journal/search';
import { useAsyncData } from '@/hooks/useAsyncData';
import { usePagedList } from '@/hooks/usePagedList';
import { useRepositories } from '@/hooks/useRepositories';
import { useTheme } from '@/theme';
import type { JournalCategory } from '@/types/userData';

const sheep = require('../../assets/images/ovelha.webp');

type Filter = 'all' | JournalCategory;

const EMPTY: Record<JournalCategory, { title: string; description: string }> = {
  reflection: {
    title: 'Nenhuma reflexão por aqui',
    description: 'Quando algo da leitura ficar com você, escreva aqui, no seu tempo.',
  },
  prayer: {
    title: 'Nenhuma oração guardada',
    description: 'Este é um bom lugar para escrever uma oração e voltar a ela depois.',
  },
  verse: {
    title: 'Nenhum versículo guardado',
    description: 'Na leitura da Bíblia, toque num versículo e escolha "Adicionar ao Diário".',
  },
  gratitude: {
    title: 'Nada registrado em Gratidão',
    description: 'Se quiser, anote algo pelo qual você é grato hoje.',
  },
  free: {
    title: 'Nenhum registro livre',
    description: 'Escreva o que quiser, sem categoria nem passagem.',
  },
};

/**
 * Diário (Etapa 5): registros reais da identidade, do mais recente ao mais
 * antigo, agrupados por período, com busca local e filtro por categoria.
 */
export default function JournalScreen() {
  const router = useRouter();
  const { spacing } = useTheme();
  const { journal } = useRepositories();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(t);
  }, [query]);
  const search = useMemo(() => buildJournalSearch(debounced), [debounced]);

  const meta = useAsyncData(
    async () => ({ total: await journal.count(), draft: await journal.getDraft(draftKey()) }),
    [journal],
  );
  const list = usePagedList(
    (limit, offset) =>
      journal.list(limit, offset, { category: filter === 'all' ? undefined : filter, search }),
    [journal, filter, search],
    30,
  );
  const today = editorialDate();
  const sections = groupEntries(list.items, today);
  const total = meta.data?.total ?? 0;
  const hasDraft = Boolean(meta.data?.draft);

  const fab = (
    <FloatingActionButton
      aboveTabBar={false}
      icon={hasDraft ? PenLine : Plus}
      accessibilityLabel={hasDraft ? 'Retomar rascunho' : 'Escrever novo registro'}
      onPress={() =>
        router.push(journalRoutes.create({ category: filter === 'all' ? undefined : filter }))
      }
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
          illustration={sheep}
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
        <View style={{ gap: spacing.md }}>
          <SearchField
            placeholder="Buscar no Diário"
            accessibilityHint="Procura em títulos, textos, categorias, passagens e conteúdos de origem"
            value={query}
            onChangeText={setQuery}
            onClear={() => setQuery('')}
          />
          <FilterChips<Filter>
            accessibilityLabel="Filtrar por categoria"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'Todos' },
              ...JOURNAL_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c].many })),
            ]}
          />
        </View>

        {list.status === 'error' ? (
          <ErrorState
            title="Não foi possível carregar os registros"
            message="Tente novamente."
            onRetry={list.reload}
          />
        ) : list.status === 'loading' && list.items.length === 0 ? (
          <LoadingState />
        ) : list.items.length === 0 ? (
          search ? (
            <EmptyState
              title="Nada encontrado"
              description="Tente outra palavra, uma referência como “Salmos 23” ou o nome de um devocional."
            />
          ) : filter !== 'all' ? (
            <EmptyState title={EMPTY[filter].title} description={EMPTY[filter].description} />
          ) : null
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
