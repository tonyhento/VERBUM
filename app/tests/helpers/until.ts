import { act } from 'expo-router/testing-library';

/**
 * Espera uma consulta assíncrona (ex.: ao SQLite) satisfazer a condição.
 * Diferente de `waitFor(async …)`, não sobrepõe chamadas de act() — sobreposição
 * deixa o renderizador inconsistente para os testes seguintes do arquivo.
 */
export async function until<T>(query: () => Promise<T>, ok: (value: T) => boolean): Promise<T> {
  let value = await query();
  for (let i = 0; i < 100 && !ok(value); i++) {
    await act(() => new Promise((resolve) => setTimeout(resolve, 40)));
    value = await query();
  }
  return value;
}
