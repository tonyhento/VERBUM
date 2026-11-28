import { View } from 'react-native';

import { Screen, ScreenIntro, UpcomingCard } from '@/components';
import { BOOKS } from '@/features/bible/books';
import { useTheme } from '@/theme';

const OLD = BOOKS.filter((book) => book.testament === 'OT').length;
const NEW = BOOKS.length - OLD;

export default function BibleScreen() {
  const { spacing } = useTheme();
  return (
    <Screen>
      <ScreenIntro
        title="Bíblia"
        description={`${OLD} livros no Antigo Testamento e ${NEW} no Novo Testamento.`}
      />
      <View style={{ gap: spacing.md }}>
        <UpcomingCard
          stage="Etapa 2"
          title="Leitura e busca"
          description="Livros, capítulos, leitor com ajuste de fonte, busca por referência e por palavra, grifos, favoritos e anotações."
        />
      </View>
    </Screen>
  );
}
