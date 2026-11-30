import { useRouter, type Href } from 'expo-router';
import { BookMarked, CalendarDays, Compass } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText, ErrorState, ListGroup, ListItem, LoadingState, Screen, ScreenIntro, SectionHeader, TextButton } from '@/components';
import { JourneyCard } from '@/features/devotional/components/HomeSections';
import { editorialDate } from '@/features/devotional/editorialDate';
import { addDays, startOfWeek } from '@/features/devotional/week';
import { KIND_LABEL, getGuided, getPlan, type ContentKind } from '@/features/explore/catalog';
import { contentHref, exploreRoutes } from '@/features/explore/navigation';
import { activeJourneyView } from '@/features/explore/primary';
import { describeActivity } from '@/features/progress/describe';
import { bibleProgress, dedupeEvents, eventsByDay, localRangeIso, planDayCompletions, summarizeWeek } from '@/features/progress/engine';
import { progressRoutes } from '@/features/progress/navigation';
import { ActivityCalendar, ActivityRow, BibleProgressCard, ContentRow, WeekSummaryCard } from '@/features/progress/components/WalkSections';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import type { EnrollmentStatus } from '@/repositories/contentRepository';
import { useTheme } from '@/theme';

const STATUS_TITLE: Record<'active' | 'paused' | 'completed', string> = {
  active: 'Em andamento',
  paused: 'Pausados',
  completed: 'Concluídos',
};

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Caminhada (Etapa 5): a trajetória da identidade com dados reais —
 * jornada principal, semana, calendário, leitura bíblica, conteúdos e
 * histórico. Sem sequências, pontuação, comparação ou culpa (D-051).
 */
export default function WalkScreen() {
  const router = useRouter();
  const { spacing } = useTheme();
  const { content, progress } = useRepositories();
  const today = editorialDate();
  const [month, setMonth] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) }));
  const [selected, setSelected] = useState<string | null>(today);
  const weekStart = startOfWeek(today);

  const data = useAsyncData(async () => {
    const week = localRangeIso(weekStart, addDays(weekStart, 7));
    const plan = getPlan('plano-biblia-em-um-ano');
    const [primary, enrollments, completed, visits, weekEvents, history, marks] = await Promise.all([
      content.primaryJourney(),
      content.list({ status: ['active', 'paused', 'completed'] }),
      progress.completedByBook(),
      progress.visitsByBook(),
      progress.eventsBetween(week.from, week.to),
      progress.history(5, 0),
      plan ? progress.planMarks(plan.id) : Promise.resolve(new Map<string, string>()),
    ]);
    const planDays = plan ? planDayCompletions(plan, marks) : [];
    return {
      primary,
      enrollments: enrollments.filter((e) => e.contentKind !== 'devotional'),
      bible: bibleProgress(completed, visits),
      week: summarizeWeek(weekStart, weekEvents, planDays),
      history: dedupeEvents(history),
      planDays: planDays.length,
    };
  }, [content, progress, weekStart]);

  const monthStart = `${month.y}-${pad(month.m)}-01`;
  const next = month.m === 12 ? { y: month.y + 1, m: 1 } : { y: month.y, m: month.m + 1 };
  const prev = month.m === 1 ? { y: month.y - 1, m: 12 } : { y: month.y, m: month.m - 1 };
  const monthData = useAsyncData(async () => {
    const r = localRangeIso(monthStart, `${next.y}-${pad(next.m)}-01`);
    return eventsByDay(await progress.eventsBetween(r.from, r.to));
  }, [progress, monthStart]);
  const counts = new Map([...(monthData.data ?? new Map()).entries()].map(([d, list]) => [d, list.length]));
  const dayEvents = selected ? (monthData.data?.get(selected) ?? []) : [];
  const canNext = `${next.y}-${pad(next.m)}` <= today.slice(0, 7);

  const go = (href: Href | null) => href && router.push(href);
  const journey = activeJourneyView(data.data?.primary ?? null);
  const enrollments = data.data?.enrollments ?? [];
  const activePlan = enrollments.find((e) => e.contentKind === 'plan' && e.status !== 'completed');

  const rowFor = (e: (typeof enrollments)[number]) => {
    const kind = e.contentKind as ContentKind;
    const statusText = e.status === 'completed' ? 'Concluído' : e.status === 'paused' ? 'Pausado' : 'Em andamento';
    if (kind === 'plan') {
      const plan = getPlan(e.contentId);
      const days = data.data?.planDays ?? 0;
      return (
        <ContentRow
          key={e.id}
          kind="plan"
          title={plan?.title ?? 'Plano de leitura'}
          meta={`${statusText} · ${days} de ${plan?.days.length ?? 0} dias`}
          done={days}
          total={plan?.days.length ?? 0}
          onOpen={() => router.push(contentHref('plan', e.contentId))}
        />
      );
    }
    const c = getGuided(e.contentId);
    const unit = kind === 'journey' ? 'etapas' : 'lições';
    return (
      <ContentRow
        key={e.id}
        kind={kind}
        title={c?.title ?? KIND_LABEL[kind].singular}
        meta={`${statusText} · ${e.completedSteps} de ${c?.steps.length ?? 0} ${unit}`}
        done={e.completedSteps}
        total={c?.steps.length ?? 0}
        onOpen={() => router.push(contentHref(kind, e.contentId))}
      />
    );
  };

  const groups = (['active', 'paused', 'completed'] as const)
    .map((status) => ({ status, items: enrollments.filter((e) => e.status === (status as EnrollmentStatus)) }))
    .filter((g) => g.items.length > 0);

  return (
    <Screen withHeader={false} withTabBar={false}>
      <ScreenIntro title="Caminhada" description="Sua trajetória com a Palavra, no seu ritmo." />
      {data.status === 'loading' && !data.data ? (
        <LoadingState />
      ) : data.status === 'error' && !data.data ? (
        <ErrorState title="Não foi possível carregar sua caminhada" message="Seus dados continuam guardados no aparelho. Tente novamente." onRetry={data.reload} />
      ) : data.data ? (
        <View style={{ gap: spacing.xl + 4 }}>
          <View style={{ gap: spacing.md - 1 }}>
            <SectionHeader title={journey ? 'Sua jornada' : activePlan ? 'Seu plano' : 'Sua jornada'} />
            {journey || !activePlan ? (
              <JourneyCard journey={journey} onExplore={() => router.push(exploreRoutes.category('jornadas'))} onContinue={() => journey && router.push(exploreRoutes.content(journey.id))} />
            ) : (
              rowFor(activePlan)
            )}
          </View>

          <View style={{ gap: spacing.md - 1 }}>
            <SectionHeader title="Esta semana" />
            <WeekSummaryCard summary={data.data.week} weekEnd={addDays(weekStart, 6)} />
          </View>

          <View style={{ gap: spacing.md - 1 }}>
            <SectionHeader title="Calendário" />
            <ActivityCalendar
              year={month.y}
              month={month.m}
              today={today}
              selected={selected}
              counts={counts}
              onSelect={setSelected}
              onPrev={() => {
                setMonth(prev);
                setSelected(null);
              }}
              onNext={() => {
                if (!canNext) return;
                setMonth(next);
                setSelected(null);
              }}
              canNext={canNext}
            />
            {selected ? (
              <View style={{ gap: spacing.xs }}>
                <AppText variant="footnote" color="textSecondary" style={{ fontWeight: '600' }} accessibilityRole="header">
                  {selected === today
                    ? 'Hoje'
                    : new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(Number(selected.slice(0, 4)), Number(selected.slice(5, 7)) - 1, Number(selected.slice(8)), 12))}
                </AppText>
                {dayEvents.length ? (
                  dayEvents.map((e) => <ActivityRow key={`${e.type}-${e.id}`} event={e} showDate={false} onOpen={() => go(describeActivity(e).href)} />)
                ) : (
                  <AppText color="textSecondary">Nenhuma atividade registrada neste dia.</AppText>
                )}
              </View>
            ) : null}
          </View>

          <View style={{ gap: spacing.md - 1 }}>
            <SectionHeader title="Leitura da Bíblia" />
            <BibleProgressCard progress={data.data.bible} onBooks={() => router.push(progressRoutes.bible)} />
          </View>

          <View style={{ gap: spacing.md - 1 }}>
            <SectionHeader title="Seus conteúdos" />
            {groups.length === 0 ? (
              <AppText color="textSecondary">Jornadas, estudos e planos que você começar aparecem aqui, com o seu progresso.</AppText>
            ) : (
              groups.map((g) => (
                <View key={g.status} style={{ gap: spacing.sm }}>
                  <AppText variant="footnote" color="textSecondary" style={{ fontWeight: '600' }}>
                    {STATUS_TITLE[g.status]}
                  </AppText>
                  {g.items.map(rowFor)}
                </View>
              ))
            )}
            <ListGroup>
              <ListItem title="Jornadas" subtitle="Leituras guiadas por alguns dias" icon={Compass} tone="warm" onPress={() => router.push(exploreRoutes.category('jornadas'))} />
              <ListItem title="Estudos bíblicos" subtitle="Lições com explicação e reflexão" icon={BookMarked} onPress={() => router.push(exploreRoutes.category('estudos'))} />
              <ListItem title="Planos de leitura" subtitle="Leia a Bíblia no seu ritmo" icon={CalendarDays} onPress={() => router.push(exploreRoutes.category('planos'))} />
            </ListGroup>
          </View>

          <View style={{ gap: spacing.md - 1 }}>
            <SectionHeader title="Histórico" />
            {data.data.history.length ? (
              <View>
                {data.data.history.map((e) => (
                  <ActivityRow key={`${e.type}-${e.id}`} event={e} onOpen={() => go(describeActivity(e).href)} />
                ))}
                <TextButton label="Ver histórico completo" onPress={() => router.push(progressRoutes.history)} />
              </View>
            ) : (
              <AppText color="textSecondary">Quando você concluir uma leitura, um devocional ou escrever no Diário, isso aparece aqui.</AppText>
            )}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
