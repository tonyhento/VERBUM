import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { AppState, View } from 'react-native';

import { ErrorState, LoadingState, Screen, ScreenIntro, SectionHeader } from '@/components';
import { bibleRoutes, readerHref } from '@/features/bible/navigation';
import { devotionalForDate } from '@/features/devotional/content';
import { DevotionalCard } from '@/features/devotional/components/DevotionalCard';
import { ContinueReadingCard, JourneyCard } from '@/features/devotional/components/HomeSections';
import { editorialDate } from '@/features/devotional/editorialDate';
import { devotionalHref } from '@/features/devotional/navigation';
import { greeting } from '@/features/devotional/week';
import { getGuided } from '@/features/explore/catalog';
import { exploreRoutes } from '@/features/explore/navigation';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRepositories } from '@/hooks/useRepositories';
import { statusOf } from '@/repositories/devotionalRepository';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useTheme } from '@/theme';

/**
 * Home: saudação pelo horário local, devocional de hoje, continuação da
 * leitura e jornada. Sem data e sem calendário semanal (D-042). Tudo vem do SQLite.
 */
export default function HomeScreen() {
  const router = useRouter();
  const { spacing } = useTheme();
  const displayName = usePreferencesStore((s) => s.displayName);
  const { devotional, reading, content } = useRepositories();

  const now = new Date();
  const today = editorialDate(now);

  const data = useAsyncData(async () => {
    const [session, position, primary] = await Promise.all([
      devotional.get(today),
      reading.getPosition(),
      content.primaryJourney(),
    ]);
    return { session, position, primary };
  }, [devotional, reading, content, today]);

  // Ao voltar do segundo plano, relê os dados (e o "hoje", caso a data tenha mudado).
  const reload = data.reload;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    return () => sub.remove();
  }, [reload]);

  const session = data.data?.session ?? null;
  const status = statusOf(session);
  const position = data.data?.position ?? null;
  const primary = data.data?.primary ?? null;
  const journey = primary ? getGuided(primary.contentId) : undefined;
  const journeyStep = journey
    ? (journey.steps.find((s) => s.id === primary?.currentStepId) ?? journey.steps[Math.min(primary?.completedSteps ?? 0, journey.steps.length - 1)])
    : undefined;
  const welcome =
    status === 'completed'
      ? 'Seu momento de hoje está guardado.'
      : status === 'in-progress'
        ? 'Seu momento de hoje está em andamento.'
        : 'Reserve alguns minutos com Deus hoje.';

  return (
    <Screen>
      <ScreenIntro title={greeting(now, displayName)} description={welcome} />
      <View style={{ gap: spacing.xl + 4 }}>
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
            devotional={devotionalForDate(today)}
            eyebrow="Devocional de hoje"
            status={status}
            session={session}
            onStart={() => router.push(devotionalHref(today))}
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
          <JourneyCard
            journey={
              journey && journeyStep && primary
                ? {
                    title: journey.title,
                    cover: journey.cover,
                    stepLabel: `Etapa ${journeyStep.order} de ${journey.steps.length} · ${journeyStep.title}`,
                    done: primary.completedSteps,
                    total: journey.steps.length,
                    paused: primary.status === 'paused',
                  }
                : null
            }
            onExplore={() => router.push('/explorar')}
            onContinue={() => journey && router.push(exploreRoutes.content(journey.id))}
          />
        </View>
      </View>
    </Screen>
  );
}
