import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components';
import { useTheme } from '@/theme';

/** Livros em três colunas, para o computador (no celular é uma lista). */
export function BookGrid({
  books,
  onOpen,
}: {
  books: { code: string; name: string; chapters: number }[];
  onOpen: (code: string) => void;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <View style={[styles.grid, { gap: spacing.md }]}>
      {books.map((book) => {
        const chapters = `${book.chapters} ${book.chapters === 1 ? 'capítulo' : 'capítulos'}`;
        return (
          <Pressable
            key={book.code}
            accessibilityRole="button"
            accessibilityLabel={`${book.name}, ${chapters}`}
            onPress={() => onOpen(book.code)}
            style={({ pressed }) => [
              styles.book,
              {
                borderRadius: radii.control,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
                backgroundColor: pressed ? colors.pressed : colors.surface,
              },
            ]}
          >
            <AppText variant="bodyStrong">{book.name}</AppText>
            <AppText variant="footnote" color="textSecondary">
              {chapters}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  book: { flexBasis: '30%', flexGrow: 1, gap: 2 },
});
