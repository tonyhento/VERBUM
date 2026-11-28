import { overlaps, selectionVerses, toggleVerse } from '@/features/bible/selection';

describe('seleção de versículos consecutivos (D-030)', () => {
  it('seleciona, estende, encolhe e limpa', () => {
    let s = toggleVerse(null, 5);
    expect(s).toEqual({ start: 5, end: 5 });
    s = toggleVerse(s, 8);
    expect(s).toEqual({ start: 5, end: 8 });
    s = toggleVerse(s, 3);
    expect(s).toEqual({ start: 3, end: 8 });
    s = toggleVerse(s, 6);
    expect(s).toEqual({ start: 3, end: 6 });
    s = toggleVerse(s, 6);
    expect(s).toEqual({ start: 3, end: 5 });
    s = toggleVerse(s, 3);
    expect(s).toEqual({ start: 4, end: 5 });
    s = toggleVerse(s, 4);
    expect(s).toEqual({ start: 5, end: 5 });
    expect(toggleVerse(s, 5)).toBeNull();
  });

  it('a seleção é sempre contínua', () => {
    expect(selectionVerses({ start: 16, end: 18 })).toEqual([16, 17, 18]);
  });

  it('detecta anotações que tocam a seleção', () => {
    expect(overlaps({ start: 3, end: 5 }, { verseStart: 5, verseEnd: 9 })).toBe(true);
    expect(overlaps({ start: 3, end: 5 }, { verseStart: 6, verseEnd: 9 })).toBe(false);
    expect(overlaps({ start: 3, end: 5 }, { verseStart: 1, verseEnd: 2 })).toBe(false);
  });
});
