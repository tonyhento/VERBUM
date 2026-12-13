import { BookMarked, CalendarDays, Compass, Sun, type LucideIcon } from 'lucide-react-native';

import type { Theme } from '@/theme';

import type { ContentKind } from './catalog';

/**
 * Identidade de cada categoria com os tokens existentes: jornadas no tom
 * quente do protótipo (.tile-warm), estudos no verde claro (.tile), planos e
 * devocionais nos tons azul e lavanda já aprovados para os grifos (D-031).
 */
export function kindIdentity(kind: ContentKind, theme: Theme): { icon: LucideIcon; tint: string; ink: string } {
  const { colors, highlights } = theme;
  switch (kind) {
    case 'journey':
      return { icon: Compass, tint: colors.warmTint, ink: colors.warmIcon };
    case 'study':
      return { icon: BookMarked, tint: colors.brandTint, ink: colors.tileIcon };
    case 'plan':
      return { icon: CalendarDays, tint: highlights.blue, ink: colors.highlightInk };
    case 'devotional':
      return { icon: Sun, tint: highlights.lavender, ink: colors.highlightInk };
  }
}
