import { fromPrototypeId } from '@/features/bible/legacy';

describe('compatibilidade com identificadores do protótipo', () => {
  it('converte capítulos com códigos antigos', () => {
    expect(fromPrototypeId('JOH-3')).toEqual({ book: 'JHN', chapter: 3 });
    expect(fromPrototypeId('GEN-41')).toEqual({ book: 'GEN', chapter: 41 });
    expect(fromPrototypeId('SOL-2')).toEqual({ book: 'SNG', chapter: 2 });
  });

  it('converte os identificadores especiais', () => {
    expect(fromPrototypeId('salmo23')).toEqual({ book: 'PSA', chapter: 23 });
    expect(fromPrototypeId('joao1/5')).toEqual({ book: 'JHN', chapter: 1, verse: 5 });
    expect(fromPrototypeId('mateus6')).toEqual({ book: 'MAT', chapter: 6 });
  });

  it('converte chaves de versículo (grifos e rascunhos)', () => {
    expect(fromPrototypeId('GEN-41/5')).toEqual({ book: 'GEN', chapter: 41, verse: 5 });
  });

  it('rejeita identificadores inválidos', () => {
    expect(fromPrototypeId('XYZ-1')).toBeNull();
    expect(fromPrototypeId('GEN-51')).toBeNull();
    expect(fromPrototypeId('GEN-1/abc')).toBeNull();
    expect(fromPrototypeId('')).toBeNull();
  });
});
