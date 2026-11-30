import { useLocalSearchParams } from 'expo-router';

import { DevotionalFlow } from '@/features/devotional/components/DevotionalFlow';

/** Devocional diário de uma data editorial (Etapa 3). */
export default function DailyDevotionalScreen() {
  const params = useLocalSearchParams<{ date: string; etapa?: string }>();
  return <DevotionalFlow mode={{ kind: 'daily', date: String(params.date ?? ''), requestedStep: params.etapa }} />;
}
