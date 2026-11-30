import type { JournalCategory } from '@/types/userData';

/**
 * Atividade espiritual registrada (5.5). Só ações explícitas entram:
 * concluir um devocional, marcar um capítulo como lido, concluir etapas,
 * lições, leituras de plano, conteúdos e criar registros no Diário.
 * Abrir telas, editar registros ou visitar capítulos não são atividades.
 */
export type ActivityEvent =
  | { type: 'devotional'; id: string; at: string; date: string; devotionalId: string; editorialDate: string | null; via: 'daily' | 'catalog' }
  | { type: 'chapter'; id: string; at: string; date: string; book: string; chapter: number }
  | { type: 'journey_step' | 'study_step'; id: string; at: string; date: string; contentId: string; stepId: string }
  | { type: 'plan_chapter'; id: string; at: string; date: string; contentId: string; stepId: string }
  | { type: 'content_completed'; id: string; at: string; date: string; contentId: string; contentKind: 'journey' | 'study' | 'plan' }
  | { type: 'journal'; id: string; at: string; date: string; entryId: string; category: JournalCategory };

export type ActivityType = ActivityEvent['type'];

export interface WeekSummary {
  /** Segunda-feira da semana (AAAA-MM-DD). */
  weekStart: string;
  chaptersRead: number;
  devotionalsCompleted: number;
  prayers: number;
  reflections: number;
  otherEntries: number;
  journeySteps: number;
  studyLessons: number;
  planDays: number;
  /** Dias da semana com alguma atividade. */
  activeDays: number;
}

export interface BookProgress {
  book: string;
  name: string;
  testament: 'OT' | 'NT';
  chapters: number;
  completed: number;
  visited: number;
}

export interface BibleProgress {
  total: number;
  completed: number;
  ot: { total: number; completed: number };
  nt: { total: number; completed: number };
  visited: number;
  revisited: number;
  books: BookProgress[];
}
