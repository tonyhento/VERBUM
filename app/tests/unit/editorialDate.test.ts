import {
  cycleIndex,
  DEVOTIONAL_CYCLE_START,
  editorialDate,
} from '@/features/devotional/editorialDate';
import { daysBetween } from '@/utils/dates';

describe('data editorial (D-012: data local do aparelho)', () => {
  it('usa a data local, não UTC', () => {
    // 23h30 locais continuam no mesmo dia, independentemente do fuso.
    expect(editorialDate(new Date(2026, 10, 28, 23, 30))).toBe('2026-11-28');
    expect(editorialDate(new Date(2026, 10, 29, 0, 0))).toBe('2026-11-29');
  });

  it('mantém o ciclo ancorado em 26/11/2026', () => {
    expect(DEVOTIONAL_CYCLE_START).toBe('2026-11-26');
    expect(cycleIndex('2026-11-26', 30)).toBe(0);
    expect(cycleIndex('2026-11-28', 30)).toBe(2);
    expect(cycleIndex('2026-12-26', 30)).toBe(0);
    expect(cycleIndex('2026-11-25', 30)).toBe(29);
  });

  it('conta dias sem efeito de horário de verão', () => {
    expect(daysBetween('2026-01-01', '2027-01-01')).toBe(365);
    expect(daysBetween('2026-11-28', '2026-11-26')).toBe(-2);
  });
});
