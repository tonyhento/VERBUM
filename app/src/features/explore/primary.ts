import type { ActiveJourney } from '@/features/devotional/components/HomeSections';
import type { Enrollment } from '@/repositories/contentRepository';

import { getGuided } from './catalog';

/**
 * Cartão "Sua jornada" a partir da jornada principal (D-044). Usado no
 * Início e na Caminhada para que as duas mostrem exatamente o mesmo.
 */
export function activeJourneyView(primary: (Enrollment & { completedSteps: number }) | null): (ActiveJourney & { id: string }) | null {
  if (!primary) return null;
  const journey = getGuided(primary.contentId);
  if (!journey) return null;
  const step =
    journey.steps.find((s) => s.id === primary.currentStepId) ??
    journey.steps[Math.min(primary.completedSteps, journey.steps.length - 1)];
  if (!step) return null;
  return {
    id: journey.id,
    title: journey.title,
    cover: journey.cover,
    stepLabel: `Etapa ${step.order} de ${journey.steps.length} · ${step.title}`,
    done: primary.completedSteps,
    total: journey.steps.length,
    paused: primary.status === 'paused',
  };
}
