import type { ImageSourcePropType } from 'react-native';

import type { BookCode } from '@/types/bible';

import data from '../../content/devotionals.json';
import { cycleIndex } from './editorialDate';

export type CoverId = 'livro' | 'vale' | 'arco' | 'paginas';

export interface Devotional {
  id: string;
  order: number;
  title: string;
  theme: string | null;
  reference: { book: BookCode; chapter: number; verse: number };
  reading: { book: BookCode; chapter: number; verseStart: number; verseEnd: number; provisional: boolean };
  complementaryRefs: { book: BookCode; chapter: number; verseStart: number; verseEnd: number }[];
  intro: string | null;
  reflection: string;
  reflectionQuestion: string | null;
  /** Oração revisada (D-020). Enquanto for null, a etapa Oração mostra só o convite à oração pessoal. */
  prayer: string | null;
  cover: CoverId;
  durationMinutes: number | null;
  editorialVersion: number;
  review: { status: string; note: string; pendingFields: string[] };
}

/** As quatro etapas do momento, na ordem. */
export const DEVOTIONAL_STEPS = ['word', 'reading', 'reflection', 'prayer'] as const;
export type DevotionalStep = (typeof DEVOTIONAL_STEPS)[number];

export const STEP_LABELS: Record<DevotionalStep, string> = {
  word: 'Palavra',
  reading: 'Leitura',
  reflection: 'Reflexão',
  prayer: 'Oração',
};

export const stepIndex = (step: DevotionalStep) => DEVOTIONAL_STEPS.indexOf(step);

export const CONTENT_VERSION: string = data.contentVersion;
export const DEVOTIONALS = data.devotionals as Devotional[];

const COVER_SOURCES: Record<CoverId, ImageSourcePropType> = {
  livro: require('../../../assets/images/devocional-livro.webp'),
  vale: require('../../../assets/images/vale.webp'),
  arco: require('../../../assets/images/devocional-arco.webp'),
  paginas: require('../../../assets/images/devocional-paginas.webp'),
};

/** Proporção (largura ÷ altura) de cada capa, conforme ASSET_INVENTORY.md. */
const COVER_ASPECT: Record<CoverId, number> = {
  livro: 1224 / 426,
  vale: 1500 / 1000,
  arco: 1224 / 361,
  paginas: 1224 / 401,
};

export interface CoverInfo {
  source: ImageSourcePropType | undefined;
  alt: string;
  aspect: number;
}

/** Uma das 4 imagens aprovadas, pelo identificador (ou nada, se não houver capa). */
export function coverById(cover: CoverId | null | undefined): CoverInfo {
  if (!cover) return { source: undefined, alt: '', aspect: 2 };
  const meta = (data.covers as Record<string, { alt: string }>)[cover];
  return { source: COVER_SOURCES[cover], alt: meta?.alt ?? '', aspect: COVER_ASPECT[cover] ?? 1.5 };
}

/** Capa estável do devocional (definida nos dados, não pela data). */
export const coverFor = (devotional: Devotional): CoverInfo => coverById(devotional.cover);

/**
 * Devocional de uma data editorial (AAAA-MM-DD, data local do aparelho — D-012).
 * Determinístico: a mesma data sempre leva ao mesmo devocional, em qualquer
 * reinício, e o ciclo de 30 se repete a partir de 26/11/2026.
 */
export function devotionalForDate(date: string): Devotional {
  const devotional = DEVOTIONALS[cycleIndex(date, DEVOTIONALS.length)];
  if (!devotional) throw new Error(`Sem devocional para ${date}`);
  return devotional;
}

export function getDevotional(id: string): Devotional | undefined {
  return DEVOTIONALS.find((d) => d.id === id);
}
