import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mockDir = mkdtempSync(join(tmpdir(), 'verbum-devflow-'));
jest.mock('expo-sqlite', () => jest.requireActual('../helpers/appHarness').mockExpoSqlite(mockDir));

/* eslint-disable import/first */
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { formatRef } from '@/features/bible/reference';
import { devotionalForDate } from '@/features/devotional/content';
import { editorialDate } from '@/features/devotional/editorialDate';
import { addDays } from '@/features/devotional/week';

import { appDir } from '../helpers/appHarness';
import { openNodeDatabase } from '../helpers/nodeSqlite';
import { until } from '../helpers/until';
/* eslint-enable import/first */

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));

const today = editorialDate();
const dev = devotionalForDate(today);
const userDb = () => openNodeDatabase(join(mockDir, 'verbum-user.db'));
const stepHeader = (label: string) => screen.findByText(new RegExp(`^${label} · \\d de 4$`));

async function query<T>(sql: string, params: (string | number)[] = []): Promise<T | null> {
  const db = userDb();
  const row = await db.getFirstAsync<T>(sql, params);
  await db.closeAsync();
  return row;
}

describe('fluxo do devocional (3.3–3.5)', () => {
  it('começa pela Home, mostra a Palavra do SQLite e guarda a etapa ao sair', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Começar meu momento' }));
    await waitFor(() => expect(router.getPathname()).toBe(`/devocional/${today}`));
    expect(await stepHeader('Palavra')).toBeTruthy();
    expect(screen.getByRole('header', { name: dev.title })).toBeTruthy();
    expect(screen.getByText(formatRef(dev.reference))).toBeTruthy();
    expect(await screen.findByText(/^“.+”$/)).toBeTruthy();
    // Nenhuma barra de abas na experiência imersiva.
    expect(screen.queryByRole('tab', { name: 'Início' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Continuar para Leitura' }));
    expect(await stepHeader('Leitura')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar para Reflexão' }));
    expect(await stepHeader('Reflexão')).toBeTruthy();

    const saved = await until(
      () =>
        query<{ current_step: string }>(
          'SELECT current_step FROM devotional_sessions WHERE editorial_date = ?',
          [today],
        ),
      (r) => r?.current_step === 'reflection',
    );
    expect(saved?.current_step).toBe('reflection');

    await fireEvent.press(screen.getByRole('button', { name: 'Sair do devocional' }));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await screen.findByRole('button', { name: 'Continuar meu momento' })).toBeTruthy();
    expect(screen.getByLabelText(/Reflexão, atual/)).toBeTruthy();

    // Retomada após reiniciar o app.
    await renderRouter(appDir, { initialUrl: `/devocional/${today}` });
    expect(await stepHeader('Reflexão')).toBeTruthy();
  });

  it('Leitura usa os mesmos registros do leitor e volta ao devocional depois da Bíblia', async () => {
    const router = await renderRouter(appDir, { initialUrl: `/devocional/${today}?etapa=reading` });
    expect(await stepHeader('Leitura')).toBeTruthy();
    const verse = await screen.findByRole('button', {
      name: new RegExp(`^Versículo ${dev.reference.verse}\\.`),
    });
    await fireEvent.press(verse);
    await fireEvent.press(await screen.findByRole('button', { name: 'Favoritar' }));
    const fav = await until(
      () =>
        query<{ n: number }>(
          'SELECT count(*) AS n FROM favorites WHERE book = ? AND chapter = ? AND verse = ? AND deleted_at IS NULL',
          [dev.reference.book, dev.reference.chapter, dev.reference.verse],
        ),
      (r) => r?.n === 1,
    );
    expect(fav?.n).toBe(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Abrir capítulo completo' }));
    await waitFor(() =>
      expect(router.getPathname()).toBe(`/leitura/${dev.reference.book}/${dev.reference.chapter}`),
    );
    const inReader = await screen.findByRole('button', {
      name: new RegExp(`^Versículo ${dev.reference.verse}\\.`),
    });
    expect(inReader.props.accessibilityLabel).toMatch(/favorito/);
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(await stepHeader('Leitura')).toBeTruthy();
  });

  it('Reflexão e Oração opcionais no Diário, sem duplicar; conclusão atualiza a Home', async () => {
    const router = await renderRouter(appDir, {
      initialUrl: `/devocional/${today}?etapa=reflection`,
    });
    expect(await stepHeader('Reflexão')).toBeTruthy();
    expect(screen.getByText(dev.reflection)).toBeTruthy();

    const reflection = screen.getByLabelText('O que ficou com você? (opcional)');
    await fireEvent.changeText(reflection, 'Descansar nele.');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Diário' }));
    expect(await screen.findByText('Salvo no Diário')).toBeTruthy();
    await fireEvent.changeText(reflection, 'Descansar nele, hoje.');
    await fireEvent.press(screen.getByRole('button', { name: 'Atualizar no Diário' }));
    await until(
      () =>
        query<{ body: string }>(
          "SELECT body FROM journal_entries WHERE source = 'devotional' AND kind = 'reflection'",
        ),
      (r) => r?.body === 'Descansar nele, hoje.',
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Continuar para Oração' }));
    expect(await stepHeader('Oração')).toBeTruthy();
    // Sem oração revisada (D-020): só o convite à oração pessoal.
    expect(screen.getByRole('header', { name: 'Um momento de oração pessoal' })).toBeTruthy();
    await fireEvent.changeText(
      screen.getByLabelText('Registrar uma oração no Diário (opcional)'),
      'Obrigado, Senhor.',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar oração no Diário' }));
    expect(await screen.findByText('Salvo no Diário')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Concluir meu momento' }));
    expect(
      await screen.findByRole('header', { name: 'Seu momento de hoje está guardado' }),
    ).toBeTruthy();

    const counts = await until(
      () =>
        query<{ entries: number; refs: number; done: number }>(
          `SELECT (SELECT count(*) FROM journal_entries WHERE source = 'devotional') AS entries,
                  (SELECT count(*) FROM journal_entry_refs r JOIN journal_entries e ON e.id = r.entry_id WHERE e.source = 'devotional') AS refs,
                  (SELECT count(*) FROM devotional_sessions WHERE completed_at IS NOT NULL) AS done`,
        ),
      (r) => r?.done === 1,
    );
    expect(counts).toEqual({ entries: 2, refs: 2, done: 1 });

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar ao início' }));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await screen.findByRole('button', { name: 'Rever devocional' })).toBeTruthy();
    expect(screen.getByLabelText('Devocional de hoje, concluído')).toBeTruthy();

    // O Diário (aberto pelo Perfil) mostra a origem de cada registro.
    await fireEvent.press(screen.getByRole('tab', { name: 'Perfil' }));
    await fireEvent.press(await screen.findByRole('button', { name: /^Diário,/ }));
    expect(await screen.findAllByText(/Devocional “/)).toHaveLength(2);
  });

  it('rever um dia concluído não duplica nem desfaz a conclusão', async () => {
    const before = await query<{ completed_at: string; id: string }>(
      'SELECT id, completed_at FROM devotional_sessions WHERE editorial_date = ?',
      [today],
    );
    await renderRouter(appDir, { initialUrl: `/devocional/${today}` });
    expect(await stepHeader('Palavra')).toBeTruthy();
    for (const next of ['Leitura', 'Reflexão', 'Oração']) {
      await fireEvent.press(screen.getByRole('button', { name: `Continuar para ${next}` }));
      expect(await stepHeader(next)).toBeTruthy();
    }
    expect(screen.getByRole('button', { name: 'Salvar oração no Diário' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Encerrar' }));
    expect(
      await screen.findByRole('header', { name: 'Seu momento de hoje está guardado' }),
    ).toBeTruthy();
    const after = await query<{ n: number; completed_at: string; id: string }>(
      'SELECT count(*) AS n, id, completed_at FROM devotional_sessions WHERE editorial_date = ?',
      [today],
    );
    expect(after).toEqual({ n: 1, id: before!.id, completed_at: before!.completed_at });
  });

  it.each([addDays(today, 1), '2026-02-30', 'amanha'])(
    'data indisponível (%s) não abre nem grava',
    async (date) => {
      await renderRouter(appDir, { initialUrl: `/devocional/${date}` });
      expect(await screen.findByRole('header', { name: 'Devocional indisponível' })).toBeTruthy();
      expect(
        await query('SELECT 1 FROM devotional_sessions WHERE editorial_date = ?', [date]),
      ).toBeNull();
    },
  );
});
