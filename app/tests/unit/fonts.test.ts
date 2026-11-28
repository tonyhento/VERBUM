import { appFonts } from '@/theme/fonts';
import { fontFamilies, textVariants } from '@/theme/typography';

describe('fontes (D-009, D-022)', () => {
  it('registra os quatro pesos da Source Serif 4 usados no app', () => {
    expect(Object.keys(appFonts).sort()).toEqual(
      [
        'SourceSerif4-Bold',
        'SourceSerif4-Italic',
        'SourceSerif4-Regular',
        'SourceSerif4-SemiBold',
      ].sort(),
    );
    for (const asset of Object.values(appFonts)) expect(asset).toBeDefined();
  });

  it('usa a serifa no texto bíblico e a fonte do sistema na interface', () => {
    expect(textVariants.scripture.fontFamily).toBe(fontFamilies.serifRegular);
    expect(textVariants.quote.fontFamily).toBe(fontFamilies.serifRegular);
    expect('fontFamily' in textVariants.body).toBe(false);
    expect('fontFamily' in textVariants.button).toBe(false);
  });

  it('respeita os limites do leitor (18–32, padrão 22, entrelinha 1,7)', () => {
    expect(textVariants.scripture.fontSize).toBe(22);
    expect(textVariants.scripture.lineHeight / textVariants.scripture.fontSize).toBeCloseTo(1.7, 1);
  });
});
