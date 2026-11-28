import { Screen, ScreenIntro, UpcomingCard } from '@/components';

export default function ExploreScreen() {
  return (
    <Screen>
      <ScreenIntro
        eyebrow="Explore a Palavra"
        title="Explorar"
        description="Encontre uma leitura guiada para o seu momento."
      />
      <UpcomingCard
        stage="Etapa 5"
        title="Jornadas, estudos e planos"
        description="Conhecendo Jesus, Como ler a Bíblia, Bíblia em um ano e conteúdos para quem está começando."
      />
    </Screen>
  );
}
