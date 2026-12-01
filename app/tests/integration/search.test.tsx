import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mockDir = mkdtempSync(join(tmpdir(), 'verbum-search-'));
jest.mock('expo-sqlite', () => jest.requireActual('../helpers/appHarness').mockExpoSqlite(mockDir));

/* eslint-disable import/first */
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { appDir } from '../helpers/appHarness';
/* eslint-enable import/first */

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));

async function search(text: string) {
  const router = await renderRouter(appDir, { initialUrl: '/busca' });
  await fireEvent.changeText(await screen.findByLabelText('Buscar na Bíblia'), text);
  return router;
}

describe('busca bíblica (2.4)', () => {
  it('mostra orientação antes de digitar', async () => {
    await renderRouter(appDir, { initialUrl: '/busca' });
    expect(await screen.findByText(/Busque por livro \(Jó\), referência/)).toBeTruthy();
  });

  it('Jo 3:16 é referência: mostra a passagem e abre o versículo direto', async () => {
    const router = await search('Jo 3:16');
    const card = await screen.findByRole('button', { name: /^João 3:16\. Porque Deus amou ao mundo/ });
    expect(screen.queryByText(/versículos$/)).toBeNull();
    await fireEvent.press(card);
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/JHN/3'));
    expect(router.getSearchParams()).toMatchObject({ verse: '16' });
  });

  it('Gênesis 41:5 sem e com acento', async () => {
    await search('genesis 41:5');
    expect(await screen.findByRole('button', { name: /^Gênesis 41:5\. Dormiu de novo/ })).toBeTruthy();
  });

  it('Salmos 23 abre o capítulo', async () => {
    const router = await search('Salmos 23');
    await fireEvent.press(await screen.findByRole('button', { name: /^Salmo 23\. 6 versículos/ }));
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/PSA/23'));
  });

  it.each([
    ['Jó', 'Jó'],
    ['João', 'João'],
    ['Jonas', 'Jonas'],
  ])('%s encontra o livro certo primeiro', async (input, name) => {
    await search(input);
    const rows = await screen.findAllByRole('button', { name: /capítulos?$/ });
    expect(String(rows[0]?.props.accessibilityLabel)).toMatch(new RegExp(`^${name}\\. `));
  });

  it('Jó abre a lista de capítulos do livro', async () => {
    const router = await search('Jó');
    await fireEvent.press(await screen.findByRole('button', { name: 'Jó. 42 capítulos' }));
    await waitFor(() => expect(router.getPathname()).toBe('/livro/JOB'));
  });

  it('"Graça" e "Graca" trazem o mesmo total, com destaque e paginação', async () => {
    await search('Graça');
    const withAccent = await screen.findByText(/^[\d.]+ versículos$/);
    const total = String(withAccent.props.children);
    expect(screen.getAllByRole('button', { name: /^[\p{L}\d ]+ \d+:\d+\. /u })).toHaveLength(30);

    // A próxima página (30) vem por rolagem ou pelo botão acessível.
    expect(screen.getByText(/^Mostrando 30 de /)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Mostrar mais resultados' }));
    expect(await screen.findByText(/^Mostrando 60 de /)).toBeTruthy();

    await search('Graca');
    expect(String((await screen.findByText(/^[\d.]+ versículos$/)).props.children)).toBe(total);
    expect(screen.getAllByText('graça', { exact: false }).length).toBeGreaterThan(0);
  });

  it('abre um resultado textual no versículo', async () => {
    const router = await search('"Deus amou ao mundo"');
    await fireEvent.press(await screen.findByRole('button', { name: /^João 3:16\. / }));
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/JHN/3'));
    expect(router.getSearchParams()).toMatchObject({ verse: '16' });
  });

  it('orienta quando a passagem não existe', async () => {
    await search('Gênesis 51');
    expect(await screen.findByText(/Essa passagem não existe\. Gênesis tem 50 capítulos/)).toBeTruthy();
    await search('João 3:99');
    expect(await screen.findByText(/João 3:99 não existe nesta edição\. João 3 tem 36 versículos/)).toBeTruthy();
  });

  it('estado vazio honesto quando nada é encontrado', async () => {
    await search('xyzwq');
    expect(await screen.findByRole('header', { name: 'Nada encontrado' })).toBeTruthy();
    expect(screen.getByTestId('mascot-busca', { includeHiddenElements: true })).toBeTruthy();
  });
});
