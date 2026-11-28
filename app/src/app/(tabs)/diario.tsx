import { EmptyState, Screen, ScreenIntro } from '@/components';

const sheep = require('../../../assets/images/ovelha.webp');

export default function JournalScreen() {
  return (
    <Screen>
      <ScreenIntro title="Diário" />
      <EmptyState
        illustration={sheep}
        title="Seu diário está em branco"
        description="Um lugar para guardar suas orações e o que ficou com você depois da leitura."
        hint="O diário chega na Etapa 4."
      />
    </Screen>
  );
}
