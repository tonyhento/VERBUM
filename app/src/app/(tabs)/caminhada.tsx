import { Screen, ScreenIntro, UpcomingCard } from '@/components';

export default function JourneyScreen() {
  return (
    <Screen>
      <ScreenIntro title="Caminhada" description="Acompanhe sua constância, no seu ritmo." />
      <UpcomingCard
        stage="Etapa 5"
        title="Sua caminhada"
        description="Jornada atual, progresso de leitura, calendário e histórico — sem rankings e sem culpa."
      />
    </Screen>
  );
}
