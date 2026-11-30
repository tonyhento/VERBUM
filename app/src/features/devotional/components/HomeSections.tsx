import { BookOpen, Compass } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, ProgressBar, Tile } from '@/components';
import { formatChapter } from '@/features/bible/reference';
import { useTheme } from '@/theme';
import type { ReadingPosition } from '@/types/userData';

import type { CoverId } from '../content';
import { CoverImage } from './CoverImage';

/** "Continue lendo": última leitura real, com a referência em destaque editorial. */
export function ContinueReadingCard({
  position,
  onResume,
  onStart,
}: {
  position: ReadingPosition | null;
  onResume: () => void;
  onStart: () => void;
}) {
  const { colors, radii, spacing } = useTheme();
  if (!position) {
    return (
      <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg + 2, gap: spacing.md }]}>
        <View style={[styles.row, { gap: spacing.md }]}>
          <Tile icon={BookOpen} />
          <AppText color="textSecondary" style={styles.flex}>
            Escolha um livro para começar. O VERBUM guarda onde você parou.
          </AppText>
        </View>
        <Button label="Abrir a Bíblia" variant="soft" onPress={onStart} />
      </View>
    );
  }
  const title = formatChapter(position.book, position.chapter);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Continuar leitura: ${title}, versículo ${position.verse}`}
      onPress={onResume}
      style={({ pressed }) => [
        styles.card,
        styles.row,
        {
          backgroundColor: pressed ? colors.pressed : colors.surface,
          borderRadius: radii.card,
          padding: spacing.lg + 2,
          gap: spacing.md + 2,
        },
      ]}
    >
      <Tile icon={BookOpen} />
      <View style={styles.flex}>
        <AppText variant="editorialSubtitle">{title}</AppText>
        <AppText variant="footnote" color="textSecondary">
          A partir do versículo {position.verse}
        </AppText>
      </View>
      <AppText variant="button" color="brand">
        Retomar
      </AppText>
    </Pressable>
  );
}

export interface ActiveJourney {
  title: string;
  cover: CoverId | null;
  /** Ex.: "Etapa 2 de 7 · Jesus acolhe quem precisa". */
  stepLabel: string;
  done: number;
  total: number;
  paused: boolean;
}

/**
 * "Sua jornada": a jornada principal real (D-044) com etapa atual e progresso;
 * sem jornada ativa, um convite discreto para conhecer as jornadas em Explorar.
 */
export function JourneyCard({
  journey,
  onExplore,
  onContinue,
}: {
  journey?: ActiveJourney | null;
  onExplore: () => void;
  onContinue?: () => void;
}) {
  const { colors, radii, spacing } = useTheme();
  if (journey) {
    return (
      <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.card, overflow: 'hidden' }]}>
        <View style={[styles.row, { padding: spacing.lg + 2, gap: spacing.md + 2 }]}>
          <View style={[styles.thumb, { borderRadius: radii.tile }]}>
            <CoverImage cover={journey.cover} min={56} max={56} />
          </View>
          <View style={[styles.flex, { gap: 2 }]}>
            <AppText variant="eyebrow" color="textSecondary">
              {journey.paused ? 'Jornada pausada' : 'Jornada em andamento'}
            </AppText>
            <AppText variant="editorialSubtitle">{journey.title}</AppText>
            <AppText variant="footnote" color="textSecondary" numberOfLines={1}>
              {journey.stepLabel}
            </AppText>
          </View>
        </View>
        <View style={{ paddingHorizontal: spacing.lg + 2, paddingBottom: spacing.lg + 2, gap: spacing.md }}>
          <ProgressBar
            value={journey.done}
            max={journey.total}
            accessibilityLabel={`${journey.done} de ${journey.total} etapas concluídas`}
          />
          <Button
            label={journey.paused ? 'Retomar jornada' : 'Continuar jornada'}
            variant="soft"
            fullWidth
            onPress={onContinue}
          />
        </View>
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Conhecer as jornadas. Leituras guiadas para alguns dias, em Explorar."
      onPress={onExplore}
      style={({ pressed }) => [
        styles.card,
        styles.row,
        {
          backgroundColor: pressed ? colors.pressed : colors.warmTint,
          borderRadius: radii.card,
          padding: spacing.lg + 2,
          gap: spacing.md + 2,
        },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: colors.surface, borderRadius: radii.tile }]}>
        <Compass size={22} color={colors.warmIcon} strokeWidth={1.8} />
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">Conhecer as jornadas</AppText>
        <AppText variant="footnote" color="textSecondary">
          Leituras guiadas para alguns dias, em Explorar.
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {},
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  thumb: { width: 56, height: 56, overflow: 'hidden' },
});
