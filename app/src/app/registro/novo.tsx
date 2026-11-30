import { Stack, useLocalSearchParams } from 'expo-router';

import { isJournalCategory } from '@/features/journal/categories';
import { JournalEditor } from '@/features/journal/components/JournalEditor';

/** Novo registro no Diário (5.3). Aceita `categoria` e `ref` ("JHN.3.16-18"). */
export default function NewJournalEntryScreen() {
  const { categoria, ref } = useLocalSearchParams<{ categoria?: string; ref?: string }>();
  return (
    <>
      <Stack.Screen options={{ title: 'Novo registro' }} />
      <JournalEditor initialCategory={isJournalCategory(categoria) ? categoria : undefined} initialRef={ref ? String(ref) : undefined} />
    </>
  );
}
