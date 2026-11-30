import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, IconButton } from '@/components';
import type { DayStatus } from '@/repositories/devotionalRepository';
import { useTheme } from '@/theme';

import { fromIsoDate, isFuture, weekMonthLabel } from '../week';

export interface WeekCalendarProps {
  days: string[];
  today: string;
  selected: string;
  statuses: Record<string, DayStatus>;
  onSelect: (date: string) => void;
  onPrevious: () => void;
  onNext?: () => void;
}

const STATUS_LABEL: Record<DayStatus, string> = {
  'not-started': 'devocional não iniciado',
  'in-progress': 'devocional em andamento',
  completed: 'devocional concluído',
};

/**
 * Faixa semanal compacta (segunda a domingo) que acompanha a Home sem
 * competir com o devocional:
 * - selecionado: círculo verde preenchido, número branco;
 * - hoje: contorno verde (quando não selecionado) e número em verde;
 * - concluído: ponto verde sob o número; em andamento: ponto vazado;
 * - futuro: esmaecido e bloqueado. O número do dia aparece sempre.
 */
export function WeekCalendar({ days, today, selected, statuses, onSelect, onPrevious, onNext }: WeekCalendarProps) {
  const { colors, spacing } = useTheme();
  const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'narrow' });
  const full = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const month = weekMonthLabel(days);

  return (
    <View>
      <View style={styles.header}>
        <AppText variant="eyebrow" color="textSecondary" style={styles.month}>
          {month.charAt(0).toLocaleUpperCase('pt-BR') + month.slice(1)}
        </AppText>
        <IconButton icon={ChevronLeft} transparent accessibilityLabel="Semana anterior" onPress={onPrevious} />
        <IconButton icon={ChevronRight} transparent accessibilityLabel="Próxima semana" onPress={onNext} disabled={!onNext} />
      </View>
      <View style={[styles.row, { marginTop: spacing.xxs }]}>
        {days.map((date) => {
          const d = fromIsoDate(date);
          const future = isFuture(date, today);
          const status: DayStatus = future ? 'not-started' : (statuses[date] ?? 'not-started');
          const isToday = date === today;
          const isSelected = date === selected;
          const label = `${full.format(d)}${isToday ? ', hoje' : ''}, ${future ? 'dia futuro' : STATUS_LABEL[status]}`;
          return (
            <Pressable
              key={date}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: isSelected, disabled: future }}
              disabled={future}
              onPress={() => onSelect(date)}
              hitSlop={4}
              style={[styles.day, { opacity: future ? 0.4 : 1 }]}
            >
              <AppText
                variant="caption"
                maxFontSizeMultiplier={1.3}
                color={isToday || isSelected ? 'brand' : 'textSecondary'}
                style={{ fontSize: 12, fontWeight: '600' }}
              >
                {weekday.format(d).toLocaleUpperCase('pt-BR').replace('.', '')}
              </AppText>
              <View
                style={[
                  styles.circle,
                  {
                    backgroundColor: isSelected ? colors.brand : 'transparent',
                    borderColor: isToday && !isSelected ? colors.brand : 'transparent',
                  },
                ]}
              >
                <AppText
                  maxFontSizeMultiplier={1.3}
                  style={{ fontSize: 16, lineHeight: 20, fontWeight: isToday || isSelected ? '800' : '600' }}
                  color={isSelected ? 'textOnBrand' : isToday ? 'brand' : 'textPrimary'}
                >
                  {d.getDate()}
                </AppText>
              </View>
              <View
                style={[
                  styles.mark,
                  status === 'completed'
                    ? { backgroundColor: colors.brand, borderColor: colors.brand }
                    : status === 'in-progress'
                      ? { backgroundColor: 'transparent', borderColor: colors.brand }
                      : { backgroundColor: 'transparent', borderColor: 'transparent' },
                ]}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginRight: -10 },
  month: { flex: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { flex: 1, alignItems: 'center', gap: 5, minHeight: 66 },
  circle: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  mark: { width: 6, height: 6, borderRadius: 3, borderWidth: 1.5 },
});
