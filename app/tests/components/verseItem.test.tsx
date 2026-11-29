import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { ReactTestRendererJSON } from 'react-test-renderer';

import { VerseItem } from '@/features/bible/components/VerseItem';
import { ThemeProvider } from '@/theme';

/**
 * Regressão (aparelho, 29/11/2026): no Android, o lineHeight de um Text
 * aninhado se aplica ao parágrafo inteiro. O número do versículo tinha
 * lineHeight 12 e as linhas do texto se sobrepunham.
 */
describe('VerseItem', () => {
  it.each([
    [18, 1.5],
    [22, 1.7],
    [32, 1.9],
  ])('todos os trechos do versículo usam a mesma entrelinha (fonte %i, %f)', async (fontSize, ratio) => {
    await render(
      <ThemeProvider preference="light">
        <VerseItem
          verse={16}
          text="Porque Deus amou ao mundo de tal maneira"
          appearance={{ fontSize, lineHeight: ratio, fontFamily: 'SourceSerif4_400Regular' }}
          favorite
          hasNote
        />
      </ThemeProvider>,
    );
    const expected = Math.round(fontSize * ratio);
    const texts: ReactTestRendererJSON[] = [];
    const walk = (node: ReturnType<typeof screen.toJSON>) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) return node.forEach(walk);
      if (node.type === 'Text') texts.push(node);
      node.children?.forEach((child) => typeof child === 'object' && walk(child));
    };
    walk(screen.toJSON());
    expect(texts.length).toBeGreaterThanOrEqual(2);
    for (const node of texts) {
      const style = StyleSheet.flatten(node.props.style);
      expect(style.lineHeight).toBe(expected);
      expect(style.lineHeight).toBeGreaterThanOrEqual(style.fontSize ?? 0);
    }
  });
});
