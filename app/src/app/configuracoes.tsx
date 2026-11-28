import { Screen, UpcomingCard } from '@/components';

/** Configurações (PER-02 a PER-05). Estrutura inicial; itens chegam na Etapa 6. */
export default function SettingsScreen() {
  return (
    <Screen withHeader={false} withTabBar={false}>
      <UpcomingCard
        stage="Etapa 6"
        title="Preferências"
        description="Aparência, leitura, notificações e sincronização serão ajustadas aqui."
      />
    </Screen>
  );
}
