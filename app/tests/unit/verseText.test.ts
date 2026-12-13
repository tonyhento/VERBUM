import { displayVerseText, stripEditorialBrackets } from '@/features/bible/verseText';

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

describe('displayVerseText (D-066)', () => {
  it('tira a letra hebraica do início das estrofes do Salmo 119', () => {
    expect(displayVerseText('[Nun]: Tua palavra é lâmpada para meus pés e luz para meu caminho.')).toBe(
      'Tua palavra é lâmpada para meus pés e luz para meu caminho.',
    );
    expect(displayVerseText('[Álefe]: Bem-aventurados são os puros [de] caminho')).toBe(
      'Bem-aventurados são os puros de caminho',
    );
    expect(displayVerseText('[Sâmeque]: Odeio os inconstantes')).toBe('Odeio os inconstantes');
  });

  it('mantém os outros inícios editoriais com dois-pontos', () => {
    expect(displayVerseText('[Dizendo]: Não toqueis em meus ungidos')).toBe(
      'Dizendo: Não toqueis em meus ungidos',
    );
    expect(displayVerseText('[Ela]: Beije-me ele')).toBe('Ela: Beije-me ele');
    expect(displayVerseText('Tua palavra [é] lâmpada')).toBe('Tua palavra é lâmpada');
  });
});
