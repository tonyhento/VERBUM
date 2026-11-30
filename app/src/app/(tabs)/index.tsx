import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import { ErrorState, LoadingState, Screen, ScreenIntro, SectionHeader } from '@/components';
import { bibleRoutes, readerHref } from '@/features/bible/navigation';
import { devotionalForDate } from '@/features/devotional/content';
import { DevotionalCard } from '@/features/devotional/components/DevotionalCard';
import { ContinueReadingCard, JourneyCard } from '@/features/devotional/components/HomeSections';
import { WeekCalendar } from '@/features/devotional/components/WeekCalendar';
import { editorialDate } from '@/features/devotional/editorialDate';
import { devotionalHref } from '@/features/devotional/navigation';
import { addDays, fromIsoDate, greeting, startOfWeek, weekDays } from '@/features/devotional/week';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { statusOf, type DayStatus } from '@/repositories/devotionalRepository';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useTheme } from '@/theme';
import { formatLongDate } from '@/utils/dates';

const capitalize = (v: string) => v.charAt(0).toLocaleUpperCase('pt-BR') + v.slice(1);

/**
 * Home (Etapa 3): saudação pelo horário local, calendário semanal, devocional
 * do dia selecionado, continuação da leitura e jornada. Tudo vem do SQLite.
 */
export default function HomeScreen() {
  const router = useRouter();
  const { spacing } = useTheme();
  const displayName = usePreferencesStore((s) => s.displayName);
  const { devotional, reading } = useRepositories();

  const now = new Date();
  const today = editorialDate(now);
  const [selected, setSelected] = useState(today);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today));
  // Se o dia virou com o app aberto, volta para a semana e o dia de hoje.
  const [lastToday, setLastToday] = useState(today);
  if (lastToday !== today) {
    setLastToday(today);
    setSelected(today);
    setWeekStart(startOfWeek(today));
  }

  const days = weekDays(weekStart);
  const data = useAsyncData(async () => {
    const [sessions, position, selectedSession] = await Promise.all([
      devotional.listBetween(days[0]!, days[6]!),
      reading.getPosition(),
      devotional.get(selected),
    ]);
    return { sessions, position, selectedSession };
  }, [devotional, reading, weekStart, selected]);

  // Ao voltar do segundo plano, relê os dados (e o "hoje", caso a data tenha mudado).
  const reload = data.reload;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    return () => sub.remove();
  }, [reload]);

  const statuses: Record<string, DayStatus> = {};
  for (const s of data.data?.sessions ?? []) statuses[s.editorialDate] = statusOf(s);
  const session = data.data?.selectedSession ?? null;
  const daily = devotionalForDate(selected);
  const position = data.data?.position ?? null;
  const currentWeek = startOfWeek(today);
  const todayStatus = statuses[today] ?? 'not-started';
  const welcome =
    todayStatus === 'completed'
      ? 'Seu momento de hoje está guardado.'
      : todayStatus === 'in-progress'
        ? 'Seu momento de hoje está em andamento.'
        : 'Reserve alguns minutos com Deus hoje.';

  return (
    <Screen>
      <ScreenIntro eyebrow={formatLongDate(now)} title={greeting(now, displayName)} description={welcome} />
      <View style={{ gap: spacing.xl + 4 }}>
        <WeekCalendar
          days={days}
          today={today}
          selected={selected}
          statuses={statuses}
          onSelect={setSelected}
          onPrevious={() => setWeekStart(addDays(weekStart, -7))}
          onNext={weekStart < currentWeek ? () => setWeekStart(addDays(weekStart, 7)) : undefined}
        />

        {data.status === 'error' ? (
          <ErrorState
            title="Não foi possível carregar seu momento"
            message="Seus dados continuam guardados no aparelho. Tente novamente."
            onRetry={data.reload}
          />
        ) : data.status === 'loading' && !data.data ? (
          <LoadingState />
        ) : (
          <DevotionalCard
            devotional={daily}
            eyebrow={
              selected === today ? 'Devocional de hoje' : capitalize(formatLongDate(fromIsoDate(selected)))
            }
            status={statusOf(session)}
            session={session}
            onStart={() => router.push(devotionalHref(selected))}
          />
        )}

        <View style={{ gap: spacing.md - 1 }}>
          <SectionHeader title="Continue lendo" />
          <ContinueReadingCard
            position={position}
            onResume={() => position && router.push(readerHref(position.book, position.chapter, position.verse))}
            onStart={() => router.push(bibleRoutes.library)}
          />
        </View>

        <View style={{ gap: spacing.md - 1 }}>
          <SectionHeader title="Sua jornada" />
          <JourneyCard onExplore={() => router.push('/explorar')} />
        </View>
      </View>
    </Screen>
  );
}
