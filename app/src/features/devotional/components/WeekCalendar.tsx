import { Check, ChevronLeft, ChevronRight } from 'lucide-react-native';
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
 * Calendário semanal compacto (segunda a domingo). Estados reais de cada dia,
 * sem cores de erro para dias sem devocional; dias futuros não são selecionáveis.
 */
export function WeekCalendar({ days, today, selected, statuses, onSelect, onPrevious, onNext }: WeekCalendarProps) {
  const { colors, spacing, radii } = useTheme();
  const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
  const full = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.header}>
        <IconButton icon={ChevronLeft} transparent accessibilityLabel="Semana anterior" onPress={onPrevious} />
        <AppText variant="bodyStrong" style={styles.month} accessibilityRole="header">
          {weekMonthLabel(days)}
        </AppText>
        <IconButton
          icon={ChevronRight}
          transparent
          accessibilityLabel="Próxima semana"
          onPress={onNext}
          disabled={!onNext}
        />
      </View>
      <View style={styles.row}>
        {days.map((date) => {
          const d = fromIsoDate(date);
          const future = isFuture(date, today);
          const status = statuses[date] ?? 'not-started';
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
              style={[
                styles.day,
                {
                  borderRadius: radii.control,
                  paddingVertical: spacing.sm,
                  backgroundColor: isSelected ? colors.brandTint : 'transparent',
                  opacity: future ? 0.45 : 1,
                },
              ]}
            >
              <AppText variant="caption" color={isSelected ? 'brand' : 'textSecondary'}>
                {weekday.format(d).replace('.', '').slice(0, 3)}
              </AppText>
              <View
                style={[
                  styles.circle,
                  {
                    backgroundColor: status === 'completed' && !future ? colors.brand : colors.surface,
                    borderColor: isToday ? colors.brand : status === 'completed' ? colors.brand : colors.separator,
                    borderWidth: isToday ? 2 : 1,
                  },
                ]}
              >
                {status === 'completed' && !future ? (
                  <Check size={16} color={colors.textOnBrand} strokeWidth={3} />
                ) : (
                  <AppText
                    style={{ fontWeight: isToday ? '800' : '600', fontSize: 15, lineHeight: 18 }}
                    color={isToday ? 'brand' : 'textPrimary'}
                  >
                    {d.getDate()}
                  </AppText>
                )}
              </View>
              <View
                style={[
                  styles.mark,
                  { backgroundColor: status === 'in-progress' && !future ? colors.brand : 'transparent' },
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
  header: { flexDirection: 'row', alignItems: 'center' },
  month: { flex: 1, textAlign: 'center', textTransform: 'capitalize' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  circle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  mark: { width: 6, height: 6, borderRadius: 3 },
});
