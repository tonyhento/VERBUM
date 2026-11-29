import type { Href } from 'expo-router';

/** Experiência imersiva do devocional de uma data editorial (AAAA-MM-DD). */
export const devotionalHref = (date: string, step?: string): Href =>
  (step ? `/devocional/${date}?etapa=${step}` : `/devocional/${date}`) as Href;
