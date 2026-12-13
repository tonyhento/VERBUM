import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';

import { NoteEditorSheet } from '@/features/bible/components/NoteEditorSheet';
import { PassageCard } from '@/features/bible/components/PassageCard';
import { PersonalList } from '@/features/bible/components/PersonalList';
import { readerHref } from '@/features/bible/navigation';
import { formatRange } from '@/features/bible/reference';
import { usePagedList } from '@/hooks/usePagedList';
import { useRepositories } from '@/hooks/useRepositories';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';
import type { NoteRecord } from '@/types/userData';
import { formatActivityDate } from '@/utils/dates';

export default function NotesScreen() {
  const router = useRouter();
  const { annotations } = useRepositories();
  const bump = useUserDataStore((s) => s.bump);
  const showToast = useToastStore((s) => s.show);
  const list = usePagedList((limit, offset) => annotations.listNotes(limit, offset), [annotations]);
  const [editing, setEditing] = useState<NoteRecord | null>(null);

  return (
    <>
      <Stack.Screen options={{ title: 'Anotações' }} />
      <PersonalList
        list={list}
        keyOf={(n) => n.id}
        emptyArt="anotacoes"
        emptyTitle="Nenhuma anotação ainda"
        emptyDescription="Toque num versículo durante a leitura e escolha “Anotar” para escrever o que ficou com você."
        renderItem={(n) => (
          <PassageCard
            reference={formatRange(n)}
            text={n.body}
            meta={`Atualizada ${formatActivityDate(n.updatedAt).toLowerCase()}`}
            onPress={() => router.push(readerHref(n.book, n.chapter, n.verseStart))}
            onEdit={() => setEditing(n)}
            editLabel={`Editar anotação de ${formatRange(n)}`}
          />
        )}
      />
      <NoteEditorSheet
        visible={editing !== null}
        reference={editing ? formatRange(editing) : ''}
        initialBody={editing?.body ?? ''}
        editing
        onClose={() => setEditing(null)}
        onSave={async (body) => {
          if (!editing) return;
          await annotations.updateNote(editing.id, body);
          setEditing(null);
          bump();
          showToast('Anotação atualizada');
        }}
        onDelete={async () => {
          if (!editing) return;
          await annotations.deleteNote(editing.id);
          setEditing(null);
          bump();
          showToast('Anotação excluída');
        }}
      />
    </>
  );
}
