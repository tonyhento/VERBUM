/** Normaliza texto para comparação: minúsculas, sem acentos e sem espaços extras. */
export function normalizeForSearch(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
