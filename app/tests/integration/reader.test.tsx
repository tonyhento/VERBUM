import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mockDir = mkdtempSync(join(tmpdir(), 'verbum-reader-'));
jest.mock('expo-sqlite', () => jest.requireActual('../helpers/appHarness').mockExpoSqlite(mockDir));

/* eslint-disable import/first */
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { usePreferencesStore } from '@/state/preferencesStore';

import { appDir } from '../helpers/appHarness';
import { openNodeDatabase } from '../helpers/nodeSqlite';
import { until } from '../helpers/until';
/* eslint-enable import/first */

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));

const userDb = () => openNodeDatabase(join(mockDir, 'verbum-user.db'));

describe('leitor bíblico (2.2)', () => {
  it('abre um capítulo com o texto integral, sem colchetes, em ordem', async () => {
    await renderRouter(appDir, { initialUrl: '/leitura/GEN/1' });
    expect(await screen.findByRole('header', { name: 'Gênesis 1' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /^Versículo 1\. No princípio criou Deus/ }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Versículo 31\./ })).toBeTruthy();
    const labels = screen.getAllByRole('button', { name: /^Versículo \d+\./ });
    expect(labels.every((l) => !/[[\]]/.test(String(l.props.accessibilityLabel)))).toBe(true);
    expect(screen.queryByRole('button', { name: /^Capítulo anterior/ })).toBeNull();
  });

  it('abrir não marca como lido; marcar e desmarcar funcionam e persistem', async () => {
    await renderRouter(appDir, { initialUrl: '/leitura/PSA/23' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Marcar capítulo como lido' }));
    expect(await screen.findByText('Capítulo lido')).toBeTruthy();
    const db = userDb();
    const visits = await db.getFirstAsync<{ open_count: number }>(
      "SELECT open_count FROM chapter_visits WHERE book = 'PSA' AND chapter = 23",
    );
    expect(visits?.open_count).toBeGreaterThanOrEqual(1);
    expect(
      await db.getFirstAsync(
        "SELECT book FROM chapter_completions WHERE book = 'PSA' AND chapter = 23 AND deleted_at IS NULL",
      ),
    ).toEqual({ book: 'PSA' });
    expect(
      await db.getFirstAsync("SELECT count(*) AS n FROM chapter_completions WHERE book = 'GEN'"),
    ).toEqual({ n: 0 });
    await db.closeAsync();

    await fireEvent.press(screen.getByRole('button', { name: 'Desmarcar capítulo lido' }));
    expect(await screen.findByRole('button', { name: 'Marcar capítulo como lido' })).toBeTruthy();
  });

  it('navega entre capítulos e atravessa livros', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/leitura/MAL/4' });
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Próximo capítulo: Mateus 1' }),
    );
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/MAT/1'));
    expect(await screen.findByRole('header', { name: 'Mateus 1' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Capítulo anterior: Malaquias 4' }));
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/MAL/4'));
  });

  it('último capítulo da Bíblia não tem "próximo"', async () => {
    await renderRouter(appDir, { initialUrl: '/leitura/REV/22' });
    expect(await screen.findByRole('header', { name: 'Apocalipse 22' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Próximo capítulo/ })).toBeNull();
    expect(screen.getByRole('button', { name: /^Versículo 21\./ })).toBeTruthy();
  });

  it('livro de um capítulo só (Obadias) abre do primeiro ao último versículo', async () => {
    await renderRouter(appDir, { initialUrl: '/leitura/OBA/1' });
    expect(await screen.findByRole('header', { name: 'Obadias 1' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Versículo 21\./ })).toBeTruthy();
  });

  it('troca de livro e capítulo pelo seletor', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/leitura/GEN/1' });
    await fireEvent.press(await screen.findByRole('button', { name: /^Gênesis 1\. Escolher/ }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'Livro' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Novo' }));
    await fireEvent.press(screen.getByRole('button', { name: 'João' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Capítulo 3' }));
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/JHN/3'));
    expect(await screen.findByRole('header', { name: 'João 3' })).toBeTruthy();
  });

  it('vai direto a um versículo e guarda a posição para "Continuar leitura"', async () => {
    await renderRouter(appDir, { initialUrl: '/leitura/GEN/41?verse=5' });
    expect(
      await screen.findByRole('button', { name: /^Versículo 5\. Dormiu de novo/ }),
    ).toBeTruthy();
    const db = userDb();
    const row = await until(
      () => db.getFirstAsync<{ verse: number }>('SELECT book, chapter, verse FROM reading_position'),
      (r) => r?.verse === 5,
    );
    await db.closeAsync();
    expect(row).toEqual({ book: 'GEN', chapter: 41, verse: 5 });

    await renderRouter(appDir, { initialUrl: '/biblia' });
    expect(await screen.findByRole('button', { name: /^Gênesis 41, Versículo 5/ })).toBeTruthy();
  });

  it('aplica a aparência na hora e restaura depois de reiniciar o app', async () => {
    await renderRouter(appDir, { initialUrl: '/leitura/JHN/1' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Aparência da leitura' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Aumentar texto' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Amplo' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Sem serifa' }));
    expect(screen.getByLabelText('Tamanho 24')).toBeTruthy();

    usePreferencesStore.setState({
      readerFontSize: 22,
      readerLineHeight: 'regular',
      readerFontFamily: 'serif',
    });
    await renderRouter(appDir, { initialUrl: '/leitura/JHN/1' });
    await screen.findByRole('header', { name: 'João 1' });
    await waitFor(() =>
      expect(usePreferencesStore.getState()).toMatchObject({
        readerFontSize: 24,
        readerLineHeight: 'relaxed',
        readerFontFamily: 'sans',
      }),
    );
  });

  it('referência inexistente mostra estado de erro com saída', async () => {
    await renderRouter(appDir, { initialUrl: '/leitura/GEN/51' });
    expect(await screen.findByText('Passagem não encontrada')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ir para a Bíblia' })).toBeTruthy();
  });
});
