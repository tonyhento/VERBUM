import { Bookmark } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, IconButton, ProgressBar } from '@/components';
import { CoverImage } from '@/features/devotional/components/CoverImage';
import type { CoverId } from '@/features/devotional/content';
import type { EnrollmentStatus } from '@/repositories/contentRepository';
import { useTheme } from '@/theme';

import { KIND_LABEL, type ContentKind } from '../catalog';
import { kindIdentity } from '../identity';

/** Selo de categoria: ícone Lucide no tom da categoria. */
export function KindBadge({ kind, size = 40 }: { kind: ContentKind; size?: number }) {
  const theme = useTheme();
  const { icon: Icon, tint, ink } = kindIdentity(kind, theme);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.badge, { width: size, height: size, borderRadius: theme.radii.tile, backgroundColor: tint }]}
    >
      <Icon size={Math.round(size * 0.52)} color={ink} strokeWidth={1.8} />
    </View>
  );
}

export interface CategoryEntry {
  kind: ContentKind;
  count: number;
  onPress: () => void;
}

/** Navegação pelas quatro categorias, em grade 2 × 2. */
export function CategoryGrid({ entries }: { entries: CategoryEntry[] }) {
  const { colors, radii, spacing } = useTheme();
  return (
    <View style={[styles.grid, { gap: spacing.sm + 2 }]}>
      {entries.map((e) => {
        const label = KIND_LABEL[e.kind].plural;
        return (
          <Pressable
            key={e.kind}
            accessibilityRole="button"
            accessibilityLabel={`${label}, ${e.count} ${e.count === 1 ? 'conteúdo' : 'conteúdos'}`}
            onPress={e.onPress}
            style={({ pressed }) => [
              styles.category,
              {
                backgroundColor: pressed ? colors.pressed : colors.surface,
                borderRadius: radii.card,
                padding: spacing.md + 2,
                gap: spacing.sm + 2,
              },
            ]}
          >
            <KindBadge kind={e.kind} size={34} />
            <View>
              <AppText variant="bodyStrong" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                {label}
              </AppText>
              <AppText variant="footnote" color="textSecondary">
                {e.count} {e.count === 1 ? 'conteúdo' : 'conteúdos'}
              </AppText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export interface ContentCardProps {
  kind: ContentKind;
  title: string;
  description: string;
  /** Ex.: "3 etapas" ou "1 de 3 etapas". */
  meta: string;
  status?: EnrollmentStatus | null;
  onOpen: () => void;
}

const ACTION: Record<EnrollmentStatus | 'none', string> = {
  none: 'Abrir',
  active: 'Continuar',
  paused: 'Retomar',
  completed: 'Rever',
  ended: 'Abrir',
};

/** Cartão de conteúdo (.explore-card do protótipo): rótulo, título, descrição e ação. */
export function ContentCard({ kind, title, description, meta, status, onOpen }: ContentCardProps) {
  const { colors, radii, spacing } = useTheme();
  const statusLabel =
    status === 'completed' ? 'Concluído' : status === 'paused' ? 'Pausado' : status === 'active' ? 'Em andamento' : null;
  const action = ACTION[status ?? 'none'];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${KIND_LABEL[kind].singular}: ${title}. ${statusLabel ? `${statusLabel}. ` : ''}${meta}. ${description}`}
      accessibilityHint={action}
      onPress={onOpen}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: pressed ? colors.pressed : colors.surface, borderRadius: radii.card, padding: spacing.lg + 2, gap: spacing.md },
      ]}
    >
      <KindBadge kind={kind} />
      <View style={[styles.flex, { gap: 3 }]}>
        <AppText variant="eyebrow" color="textSecondary">
          {statusLabel ? `${statusLabel} · ${meta}` : `${KIND_LABEL[kind].singular} · ${meta}`}
        </AppText>
        <AppText variant="title">{title}</AppText>
        <AppText color="textSecondary" numberOfLines={3}>
          {description}
        </AppText>
        <AppText variant="button" color="brand" style={{ marginTop: spacing.xs }}>
          {action}
        </AppText>
      </View>
    </Pressable>
  );
}

/** Destaque: jornada principal em andamento ou uma sugestão para começar. */
export function FeaturedCard(props: {
  kind: ContentKind;
  cover: CoverId | null;
  eyebrow: string;
  title: string;
  description: string;
  progress?: { done: number; total: number } | null;
  action: string;
  onPress: () => void;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <View style={[styles.featured, { backgroundColor: colors.surface, borderRadius: radii.sheet }]}>
      <CoverImage cover={props.cover} min={110} max={150} />
      <View style={{ padding: spacing.xl - 4, gap: spacing.xs + 2 }}>
        <AppText variant="eyebrow" color="textSecondary">
          {props.eyebrow}
        </AppText>
        <AppText variant="editorialTitle" accessibilityRole="header">
          {props.title}
        </AppText>
        <AppText color="textSecondary">{props.description}</AppText>
        {props.progress ? (
          <View style={{ gap: spacing.xs, marginTop: spacing.sm }}>
            <ProgressBar
              value={props.progress.done}
              max={props.progress.total}
              accessibilityLabel={`${props.progress.done} de ${props.progress.total} concluídas`}
            />
            <AppText variant="footnote" color="textSecondary">
              {props.progress.done} de {props.progress.total} concluídas
            </AppText>
          </View>
        ) : null}
        <View style={{ marginTop: spacing.md }}>
          <Button label={props.action} fullWidth onPress={props.onPress} />
        </View>
      </View>
    </View>
  );
}

/** Botão de salvar conteúdo (não inicia nada). */
export function SaveToggle({ saved, onToggle, title }: { saved: boolean; onToggle: () => void; title: string }) {
  return (
    <IconButton
      icon={Bookmark}
      accessibilityLabel={saved ? `Remover ${title} dos salvos` : `Salvar ${title}`}
      active={saved}
      onPress={onToggle}
    />
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  category: { flexBasis: '47%', flexGrow: 1 },
  flex: { flex: 1, minWidth: 0 },
  card: { flexDirection: 'row', alignItems: 'flex-start' },
  featured: { overflow: 'hidden' },
});
