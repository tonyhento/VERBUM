import { stripEditorialBrackets } from '@/features/bible/verseText';

describe('stripEditorialBrackets', () => {
  it('mantém o conteúdo interno e remove os colchetes', () => {
    expect(stripEditorialBrackets('A graça [seja] com todos vós.')).toBe(
      'A graça seja com todos vós.',
    );
  });

  it('trata vários colchetes e colchetes junto à pontuação', () => {
    expect(stripEditorialBrackets('Arruinai[-a], arruinai[-a], até aos seus')).toBe(
      'Arruinai-a, arruinai-a, até aos seus',
    );
  });

  it('não altera textos sem colchetes', () => {
    expect(stripEditorialBrackets('No princípio criou Deus')).toBe('No princípio criou Deus');
  });
});
