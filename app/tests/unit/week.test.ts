import { addDays, greeting, isFuture, startOfWeek, weekDays, weekMonthLabel } from '@/features/devotional/week';

describe('semana do calendário (segunda a domingo)', () => {
  it('começa na segunda', () => {
    expect(startOfWeek('2026-11-29')).toBe('2026-11-23'); // domingo → segunda anterior
    expect(startOfWeek('2026-11-23')).toBe('2026-11-23'); // segunda
    expect(startOfWeek('2026-11-26')).toBe('2026-11-23');
  });

  it('atravessa mês e ano', () => {
    expect(weekDays(startOfWeek('2026-12-02'))).toEqual([
      '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06',
    ]);
    expect(weekDays(startOfWeek('2027-01-01'))[0]).toBe('2026-12-28');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('rotula o mês da semana', () => {
    expect(weekMonthLabel(weekDays('2026-11-23'))).toBe('novembro de 2026');
    expect(weekMonthLabel(weekDays('2026-11-30'))).toMatch(/^nov\.? – dez\.? de 2026$/);
    expect(weekMonthLabel(weekDays('2026-12-28'))).toMatch(/^dez\.? – jan\.? de 2026\/2027$/);
  });

  it('dias futuros', () => {
    expect(isFuture('2026-11-30', '2026-11-29')).toBe(true);
    expect(isFuture('2026-11-29', '2026-11-29')).toBe(false);
    expect(isFuture('2026-11-01', '2026-11-29')).toBe(false);
  });
});

describe('saudação pelo horário local', () => {
  const at = (h: number) => new Date(2026, 10, 29, h, 30);
  it.each([
    [5, 'Bom dia!'],
    [11, 'Bom dia!'],
    [12, 'Boa tarde!'],
    [17, 'Boa tarde!'],
    [18, 'Boa noite!'],
    [0, 'Boa noite!'],
    [4, 'Boa noite!'],
  ])('%i h → %s', (h, expected) => {
    expect(greeting(at(h))).toBe(expected);
  });

  it('usa o primeiro nome quando existe e cabe', () => {
    expect(greeting(at(9), 'Hentony Almeida')).toBe('Bom dia, Hentony.');
    expect(greeting(at(9), '   ')).toBe('Bom dia!');
    expect(greeting(at(9), 'Maximilianoaugustino')).toBe('Bom dia!');
  });
});
