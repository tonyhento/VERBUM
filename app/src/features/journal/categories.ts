import { BookOpen, Feather, HandHeart, Heart, PenLine, type LucideIcon } from 'lucide-react-native';

import type { Theme } from '@/theme';
import type { JournalCategory } from '@/types/userData';

/** Ordem de exibição das categorias do Diário (D-048). */
export const JOURNAL_CATEGORIES: readonly JournalCategory[] = ['reflection', 'prayer', 'verse', 'gratitude', 'free'];

export const CATEGORY_LABEL: Record<JournalCategory, { one: string; many: string }> = {
  reflection: { one: 'Reflexão', many: 'Reflexões' },
  prayer: { one: 'Oração', many: 'Orações' },
  verse: { one: 'Versículo', many: 'Versículos' },
  gratitude: { one: 'Gratidão', many: 'Gratidão' },
  free: { one: 'Registro livre', many: 'Registros livres' },
};

/** Termos de busca que correspondem a cada categoria (sem acentos). */
const CATEGORY_TERMS: Record<JournalCategory, string[]> = {
  reflection: ['reflexao', 'reflexoes'],
  prayer: ['oracao', 'oracoes'],
  verse: ['versiculo', 'versiculos'],
  gratitude: ['gratidao', 'agradecimento', 'agradecimentos'],
  free: ['registro livre', 'registros livres', 'livre', 'livres'],
};

export function categoriesMatching(normalized: string): JournalCategory[] {
  if (normalized.length < 3) return [];
  return JOURNAL_CATEGORIES.filter((c) => CATEGORY_TERMS[c].some((t) => t.startsWith(normalized)));
}

export function isJournalCategory(value: unknown): value is JournalCategory {
  return typeof value === 'string' && (JOURNAL_CATEGORIES as readonly string[]).includes(value);
}

/**
 * Ícone e tons de cada categoria, com os tokens já aprovados. A cor nunca
 * aparece sozinha: o nome da categoria acompanha o ícone (D-048).
 */
export function categoryIdentity(category: JournalCategory, theme: Theme): { icon: LucideIcon; tint: string; ink: string } {
  const { colors, highlights } = theme;
  switch (category) {
    case 'reflection':
      return { icon: Feather, tint: colors.brandTint, ink: colors.tileIcon };
    case 'prayer':
      return { icon: HandHeart, tint: highlights.lavender, ink: colors.highlightInk };
    case 'verse':
      return { icon: BookOpen, tint: highlights.yellow, ink: colors.highlightInk };
    case 'gratitude':
      return { icon: Heart, tint: colors.warmTint, ink: colors.warmIcon };
    case 'free':
      return { icon: PenLine, tint: colors.segmentedTrack, ink: colors.textSecondary };
  }
}
