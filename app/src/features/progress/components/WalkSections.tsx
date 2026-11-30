import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, IconButton, ProgressBar } from '@/components';
import { fromIsoDate } from '@/features/devotional/week';
import { KIND_LABEL, type ContentKind } from '@/features/explore/catalog';
import { KindBadge } from '@/features/explore/components/ExploreCards';
import { useTheme } from '@/theme';

import { describeActivity } from '../describe';
import { monthGrid, percent } from '../engine';
import type { ActivityEvent, BibleProgress, WeekSummary } from '../types';

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`;

/** Linhas do resumo semanal: só os indicadores com atividade real. */
export function weekLines(s: WeekSummary): string[] {
  return [
    s.chaptersRead ? plural(s.chaptersRead, 'capítulo lido', 'capítulos lidos') : null,
    s.devotionalsCompleted ? plural(s.devotionalsCompleted, 'devocional concluído', 'devocionais concluídos') : null,
    s.prayers ? plural(s.prayers, 'oração registrada', 'orações registradas') : null,
    s.reflections ? plural(s.reflections, 'reflexão registrada', 'reflexões registradas') : null,
    s.otherEntries ? plural(s.otherEntries, 'outro registro no Diário', 'outros registros no Diário') : null,
    s.journeySteps ? plural(s.journeySteps, 'etapa de jornada', 'etapas de jornada') : null,
    s.studyLessons ? plural(s.studyLessons, 'lição de estudo', 'lições de estudo') : null,
    s.planDays ? plural(s.planDays, 'dia do plano concluído', 'dias do plano concluídos') : null,
  ].filter((x): x is string => x !== null);
}

const shortDay = (iso: string) => new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' }).format(fromIsoDate(iso));

export function WeekSummaryCard({ summary, weekEnd }: { summary: WeekSummary; weekEnd: string }) {
  const { colors, radii, spacing } = useTheme();
  const lines = weekLines(summary);
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg + 2, gap: spacing.sm }}>
      <AppText variant="footnote" color="textSecondary">
        De {shortDay(summary.weekStart)} a {shortDay(weekEnd)}
      </AppText>
      {lines.length ? (
        <View style={{ gap: spacing.xs + 2 }} accessibilityLabel={`Nesta semana: ${lines.join(', ')}`} accessible>
          {lines.map((l) => (
            <View key={l} style={[styles.row, { gap: spacing.sm }]}>
              <View style={[styles.dot, { backgroundColor: colors.brand }]} />
              <AppText>{l}</AppText>
            </View>
          ))}
        </View>
      ) : (
        <AppText color="textSecondary">
          Ainda não há atividade registrada nesta semana. Leituras, devocionais e registros do Diário aparecem aqui.
        </AppText>
      )}
    </View>
  );
}

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const WEEKDAY_NAMES = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

/**
 * Calendário mensal (5.6): hoje com contorno, dias com atividade com um
 * ponto verde. Dias sem atividade ficam neutros — nada vermelho, nada negativo.
 */
export function ActivityCalendar({
  year,
  month,
  today,
  selected,
  counts,
  onSelect,
  onPrev,
  onNext,
  canNext,
}: {
  year: number;
  month: number;
  today: string;
  selected: string | null;
  counts: Map<string, number>;
  onSelect: (date: string) => void;
  onPrev: () => void;
  onNext: () => void;
  canNext: boolean;
}) {
  const { colors, radii, spacing } = useTheme();
  const label = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 15));
  const title = label.charAt(0).toUpperCase() + label.slice(1);
  const weeks = monthGrid(year, month);
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.md, gap: spacing.sm }}>
      <View style={[styles.row, styles.between]}>
        <IconButton icon={ChevronLeft} accessibilityLabel="Mês anterior" transparent onPress={onPrev} />
        <AppText variant="bodyStrong" accessibilityRole="header" accessibilityLiveRegion="polite">
          {title}
        </AppText>
        <IconButton icon={ChevronRight} accessibilityLabel="Próximo mês" transparent disabled={!canNext} onPress={onNext} />
      </View>
      <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {WEEKDAYS.map((d, i) => (
          <AppText key={i} variant="footnote" color="textSecondary" style={[styles.cell, styles.center]}>
            {d}
          </AppText>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <View key={wi} style={styles.row}>
          {week.map((date, di) => {
            if (!date) return <View key={di} style={styles.cell} />;
            const n = counts.get(date) ?? 0;
            const isToday = date === today;
            const isSelected = date === selected;
            const future = date > today;
            const day = Number(date.slice(8));
            return (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected, disabled: future }}
                accessibilityLabel={`${WEEKDAY_NAMES[di]}, ${day}${isToday ? ', hoje' : ''}${n ? `, ${plural(n, 'atividade', 'atividades')}` : ''}`}
                disabled={future}
                onPress={() => onSelect(date)}
                style={styles.cell}
              >
                <View
                  style={[
                    styles.day,
                    {
                      borderRadius: radii.pill,
                      backgroundColor: isSelected ? colors.brandTint : 'transparent',
                      borderWidth: isToday ? 1.5 : 0,
                      borderColor: colors.brand,
                    },
                  ]}
                >
                  <AppText
                    variant="footnote"
                    style={{ fontWeight: isToday || isSelected ? '700' : '400', color: future ? colors.chevron : colors.textPrimary }}
                  >
                    {day}
                  </AppText>
                </View>
                <View style={[styles.mark, { backgroundColor: n ? colors.brand : 'transparent' }]} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Atividade no histórico: título e identificação mínima; abre só por toque. */
export function ActivityRow({ event, onOpen, showDate = true }: { event: ActivityEvent; onOpen?: () => void; showDate?: boolean }) {
  const { colors, spacing } = useTheme();
  const d = describeActivity(event);
  const when = new Intl.DateTimeFormat('pt-BR', showDate ? { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { hour: '2-digit', minute: '2-digit' }).format(
    new Date(event.at),
  );
  return (
    <Pressable
      accessibilityRole={d.href && onOpen ? 'button' : undefined}
      accessibilityLabel={[d.title, d.detail, when].filter(Boolean).join(', ')}
      disabled={!d.href || !onOpen}
      onPress={onOpen}
      style={({ pressed }) => [styles.row, { paddingVertical: spacing.sm + 2, gap: spacing.md, backgroundColor: pressed ? colors.pressed : 'transparent' }]}
    >
      <View style={[styles.dot, { backgroundColor: colors.brand, marginTop: 2 }]} />
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{d.title}</AppText>
        {d.detail ? (
          <AppText variant="footnote" color="textSecondary" numberOfLines={1}>
            {d.detail}
          </AppText>
        ) : null}
      </View>
      <AppText variant="footnote" color="textSecondary">
        {when}
      </AppText>
      {d.href && onOpen ? <ChevronRight size={16} color={colors.chevron} strokeWidth={2} /> : null}
    </Pressable>
  );
}

export function BibleProgressCard({ progress, onBooks }: { progress: BibleProgress; onBooks: () => void }) {
  const { colors, radii, spacing } = useTheme();
  const pct = percent(progress.completed, progress.total);
  const row = (label: string, done: number, total: number) => (
    <View style={{ gap: spacing.xs }}>
      <View style={[styles.row, styles.between]}>
        <AppText variant="footnote">{label}</AppText>
        <AppText variant="footnote" color="textSecondary">
          {done.toLocaleString('pt-BR')} de {total.toLocaleString('pt-BR')}
        </AppText>
      </View>
      <ProgressBar value={done} max={total} accessibilityLabel={`${label}: ${done} de ${total} capítulos lidos`} />
    </View>
  );
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing.lg + 2, gap: spacing.md }}>
      <View>
        <AppText variant="editorialSubtitle">
          {progress.completed.toLocaleString('pt-BR')} de {progress.total.toLocaleString('pt-BR')} capítulos
        </AppText>
        <AppText variant="footnote" color="textSecondary">
          {progress.completed ? `${pct}% da Bíblia marcada como lida` : 'Marque um capítulo como lido no leitor para começar.'}
        </AppText>
      </View>
      <ProgressBar value={progress.completed} max={progress.total} accessibilityLabel={`${progress.completed} de ${progress.total} capítulos da Bíblia lidos`} />
      {row('Antigo Testamento', progress.ot.completed, progress.ot.total)}
      {row('Novo Testamento', progress.nt.completed, progress.nt.total)}
      {progress.visited ? (
        <AppText variant="footnote" color="textSecondary">
          {plural(progress.visited, 'capítulo aberto', 'capítulos abertos')}
          {progress.revisited ? ` · ${plural(progress.revisited, 'aberto mais de uma vez', 'abertos mais de uma vez')}` : ''}. Abrir não conta como lido.
        </AppText>
      ) : null}
      <Pressable accessibilityRole="button" onPress={onBooks} style={{ minHeight: 44, justifyContent: 'center' }}>
        <AppText variant="button" color="brand">
          Ver progresso por livro
        </AppText>
      </Pressable>
    </View>
  );
}

/** Conteúdo iniciado (jornada, estudo ou plano), compacto. */
export function ContentRow({
  kind,
  title,
  meta,
  done,
  total,
  onOpen,
}: {
  kind: ContentKind;
  title: string;
  meta: string;
  done: number;
  total: number;
  onOpen: () => void;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${KIND_LABEL[kind].singular}: ${title}. ${meta}`}
      onPress={onOpen}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? colors.pressed : colors.surface, borderRadius: radii.card, padding: spacing.lg, gap: spacing.md },
      ]}
    >
      <KindBadge kind={kind} />
      <View style={[styles.flex, { gap: spacing.xs }]}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="footnote" color="textSecondary" numberOfLines={1}>
          {meta}
        </AppText>
        {total > 0 ? <ProgressBar value={done} max={total} accessibilityLabel={meta} /> : null}
      </View>
      <ChevronRight size={18} color={colors.chevron} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
  flex: { flex: 1, minWidth: 0 },
  center: { textAlign: 'center' },
  cell: { flex: 1, alignItems: 'center', minHeight: 46 },
  day: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  mark: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
