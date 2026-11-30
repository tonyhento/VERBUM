import { useLocalSearchParams } from 'expo-router';

import { DevotionalFlow } from '@/features/devotional/components/DevotionalFlow';

/** Devocional aberto pelo catálogo de Explorar: mesmo fluxo, progresso separado do diário (D-046). */
export default function LibraryDevotionalScreen() {
  const params = useLocalSearchParams<{ id: string; etapa?: string }>();
  return <DevotionalFlow mode={{ kind: 'library', id: String(params.id ?? ''), requestedStep: params.etapa }} />;
}
