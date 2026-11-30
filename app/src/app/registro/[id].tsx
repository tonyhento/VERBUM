import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, EmptyState, ErrorState, LoadingState, Screen, TextButton } from '@/components';
import { readerHref } from '@/features/bible/navigation';
import { formatRange, toCanonicalRef } from '@/features/bible/reference';
import { editorialDate } from '@/features/devotional/editorialDate';
import { CATEGORY_LABEL } from '@/features/journal/categories';
import { CategoryTile } from '@/features/journal/components/CategoryTile';
import { EDITIONS } from '@/features/journal/components/JournalEditor';
import { journalRoutes } from '@/features/journal/navigation';
import { journalOriginLink } from '@/features/journal/origin';
import { entryDayLabel } from '@/features/journal/search';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';
import { useTheme } from '@/theme';
import { formatDateTime } from '@/utils/dates';

/** Registro completo do Diário (5.3 e 5.4): texto, passagens, origem, editar e excluir. */
export default function JournalEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { spacing, fonts, text } = useTheme();
  const { journal } = useRepositories();
  const bump = useUserDataStore((s) => s.bump);
  const showToast = useToastStore((s) => s.show);
  const data = useAsyncData(() => journal.get(String(id)), [journal, id]);
  const entry = data.data;
  const today = editorialDate();

  const confirmDelete = () => {
    if (!entry) return;
    Alert.alert(
      'Excluir registro?',
      'Ele sai do Diário e esta ação não pode ser desfeita. Grifos, favoritos e anotações da Bíblia não são afetados.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await journal.remove(entry.id);
              bump();
              showToast('Registro excluído');
              router.back();
            } catch {
              Alert.alert('Não foi possível excluir', 'Tente novamente.');
            }
          },
        },
      ],
    );
  };

  if (data.status === 'loading' && !entry) return <LoadingState />;
  if (data.status === 'error' && !entry) {
    return <ErrorState title="Não foi possível abrir o registro" message="Tente novamente." onRetry={data.reload} />;
  }
  if (!entry) {
    return (
      <Screen withHeader={false} withTabBar={false}>
        <Stack.Screen options={{ title: 'Registro' }} />
        <EmptyState title="Registro não encontrado" description="Ele pode ter sido excluído ou pertencer a outra conta." />
      </Screen>
    );
  }

  const label = CATEGORY_LABEL[entry.category].one;
  const origin = journalOriginLink(entry);
  const edited = entry.revision > 1 && entry.updatedAt !== entry.createdAt;
  const firstRef = entry.refs[0];

  return (
    <Screen withHeader={false} withTabBar={false}>
      <Stack.Screen options={{ title: label }} />
      <View style={{ gap: spacing.xl }}>
        <View style={[styles.row, { gap: spacing.md }]}>
          <CategoryTile category={entry.category} size={40} />
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{label}</AppText>
            <AppText variant="footnote" color="textSecondary">
              {entryDayLabel(entry.entryDate, today)}
            </AppText>
          </View>
        </View>

        {entry.title ? (
          <AppText variant="editorialSubtitle" accessibilityRole="header">
            {entry.title}
          </AppText>
        ) : null}

        {entry.body ? (
          <AppText selectable style={{ fontFamily: fonts.serifRegular, fontSize: text.passage.fontSize, lineHeight: text.passage.lineHeight }}>
            {entry.body}
          </AppText>
        ) : (
          <AppText color="textSecondary">Sem texto pessoal. Toque em Editar para escrever.</AppText>
        )}

        {entry.refs.map((ref) => (
          <Card key={`${ref.book}.${ref.chapter}.${ref.verseStart}-${ref.verseEnd}`} tone="verse">
            <View style={{ gap: spacing.sm }}>
              <AppText variant="passage">“{ref.quotedText}”</AppText>
              <AppText variant="bodyStrong" color="brand">
                {formatRange(ref)}
              </AppText>
              <AppText variant="footnote" color="textSecondary">
                {EDITIONS[ref.translationId] ?? ref.translationId}
              </AppText>
              <TextButton
                label="Abrir na Bíblia"
                accessibilityLabel={`Abrir ${formatRange(ref)} na Bíblia`}
                onPress={() => router.push(readerHref(ref.book, ref.chapter, ref.verseStart))}
              />
            </View>
          </Card>
        ))}

        {origin ? (
          <View style={{ gap: spacing.xs }}>
            <AppText variant="footnote" color="textSecondary" style={{ fontWeight: '600' }}>
              Origem
            </AppText>
            <AppText variant="bodyStrong">{origin.label}</AppText>
            {origin.detail ? <AppText color="textSecondary">{origin.detail}</AppText> : null}
            {origin.href ? (
              <TextButton label={origin.action} onPress={() => router.push(origin.href!)} />
            ) : (
              <AppText variant="footnote" color="textSecondary">
                O conteúdo de origem não está mais disponível. O registro continua guardado.
              </AppText>
            )}
          </View>
        ) : entry.source === 'bible' ? (
          <AppText variant="footnote" color="textSecondary">
            Adicionado durante a leitura da Bíblia.
          </AppText>
        ) : null}

        <AppText variant="footnote" color="textSecondary">
          Criado em {formatDateTime(entry.createdAt)}
          {edited ? `\nEditado em ${formatDateTime(entry.updatedAt)}` : ''}
        </AppText>

        <View style={[styles.row, { gap: spacing.sm }]}>
          <Button label="Editar" variant="soft" onPress={() => router.push(journalRoutes.edit(entry.id))} />
          <Button label="Excluir" variant="danger" onPress={confirmDelete} />
        </View>
        {entry.source !== 'free' && firstRef ? (
          <TextButton
            label="Novo registro com esta passagem"
            onPress={() =>
              router.push(
                journalRoutes.create({
                  ref: `${toCanonicalRef({ book: firstRef.book, chapter: firstRef.chapter, verse: firstRef.verseStart })}${firstRef.verseEnd > firstRef.verseStart ? `-${firstRef.verseEnd}` : ''}`,
                }),
              )
            }
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
