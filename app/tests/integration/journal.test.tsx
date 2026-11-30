import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mockDir = mkdtempSync(join(tmpdir(), 'verbum-journal-ui-'));
jest.mock('expo-sqlite', () => jest.requireActual('../helpers/appHarness').mockExpoSqlite(mockDir));

/* eslint-disable import/first */
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { router as appRouter } from 'expo-router';
import { Alert, type AlertButton } from 'react-native';

import { migrateUserDatabase } from '@/database/migrations';
import { createJournalRepository } from '@/repositories/journalRepository';

import { appDir } from '../helpers/appHarness';
import { openNodeDatabase } from '../helpers/nodeSqlite';
/* eslint-enable import/first */

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));

const userDb = () => openNodeDatabase(join(mockDir, 'verbum-user.db'));

async function query<T>(sql: string, params: (string | number)[] = []): Promise<T | null> {
  const db = userDb();
  const row = await db.getFirstAsync<T>(sql, params);
  await db.closeAsync();
  return row;
}

async function seed(fn: (j: ReturnType<typeof createJournalRepository>) => Promise<unknown>) {
  const db = userDb();
  await migrateUserDatabase(db);
  await fn(createJournalRepository(db, 'guest'));
  await db.closeAsync();
}

/**
 * O renderRouter liga relógio simulado: avança o tempo (rascunho automático,
 * espera da busca) e consulta até a condição valer.
 */
async function tick(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}
async function until<T>(q: () => Promise<T>, ok: (v: T) => boolean): Promise<T> {
  let v = await q();
  for (let i = 0; i < 40 && !ok(v); i++) {
    await tick(50);
    v = await q();
  }
  return v;
}

/** Captura os botões do próximo Alert. */
function captureAlert() {
  const box: { title?: string | null; buttons: AlertButton[] } = { buttons: [] };
  const spy = jest.spyOn(Alert, 'alert').mockImplementation((title, _m, buttons) => {
    box.title = title;
    box.buttons = buttons ?? [];
  });
  const press = async (text: string) => {
    const b = box.buttons.find((x) => x.text === text);
    await act(async () => {
      b?.onPress?.();
    });
  };
  return { box, spy, press };
}

describe('Diário (Etapa 5)', () => {
  it('vazio: ovelha e convite; criar um registro livre com categoria, título e passagem', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/diario' });
    expect(await screen.findByRole('header', { name: 'Diário' })).toBeTruthy();
    expect(await screen.findByText('Seu diário está em branco')).toBeTruthy();
    expect(screen.getByText('Toque em + para escrever seu primeiro registro.')).toBeTruthy();
    expect(screen.queryByRole('search')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Escrever novo registro' }));
    await waitFor(() => expect(router.getPathname()).toBe('/registro/novo'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Oração' }));
    expect(screen.getByRole('button', { name: 'Oração' }).props.accessibilityState).toMatchObject({ selected: true });
    await fireEvent.changeText(screen.getByLabelText('Título (opcional)'), 'Pela família');
    await fireEvent.changeText(screen.getByLabelText('Seu registro'), 'Senhor, cuida de nós.');
    await fireEvent.changeText(screen.getByLabelText('Adicionar passagem bíblica'), 'Jo 3:16');
    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar' }));
    expect(await screen.findByRole('button', { name: 'Remover passagem João 3:16' })).toBeTruthy();
    expect(screen.getByText(/^“Porque Deus amou ao mundo/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar registro' }));
    await waitFor(() => expect(router.getPathname()).toMatch(/^\/registro\/[0-9a-f-]{36}$/));
    expect(await screen.findByRole('header', { name: 'Pela família' })).toBeTruthy();
    expect(screen.getByText('Senhor, cuida de nós.')).toBeTruthy();
    expect(screen.getByText('Bíblia Livre (BLIVRE), 2018')).toBeTruthy();
    const row = await query<{ category: string; source: string; n: number }>(
      `SELECT e.category, e.source, (SELECT count(*) FROM journal_entry_refs r WHERE r.entry_id = e.id) AS n FROM journal_entries e`,
    );
    expect(row).toEqual({ category: 'prayer', source: 'free', n: 1 });
    // Salvar remove o rascunho.
    expect(await query('SELECT count(*) AS n FROM journal_drafts')).toEqual({ n: 0 });
  });

  it('passagem inexistente é explicada e não entra no registro', async () => {
    await renderRouter(appDir, { initialUrl: '/registro/novo' });
    await fireEvent.changeText(await screen.findByLabelText('Adicionar passagem bíblica'), 'Salmos 23:99');
    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar' }));
    expect(await screen.findByText('Salmos 23 não tem o versículo 99.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Adicionar passagem bíblica'), 'graça');
    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar' }));
    expect(await screen.findByText(/^Digite livro, capítulo e versículo/)).toBeTruthy();
  });

  it('rascunho: grava sozinho, pergunta ao sair e é recuperado depois', async () => {
    const alert = captureAlert();
    const router = await renderRouter(appDir, { initialUrl: '/diario' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Escrever novo registro' }));
    await fireEvent.changeText(await screen.findByLabelText('Seu registro'), 'Ainda pensando nisso');
    const draft = await until(
      () => query<{ payload: string }>("SELECT payload FROM journal_drafts WHERE draft_key = 'novo'"),
      (r) => r !== null,
    );
    expect(JSON.parse(draft!.payload)).toMatchObject({ body: 'Ainda pensando nisso' });
    expect(await screen.findByText(/^Rascunho guardado hoje às/)).toBeTruthy();
    // Rascunho não é registro.
    expect(await query('SELECT count(*) AS n FROM journal_entries WHERE deleted_at IS NULL')).toEqual({ n: 1 });

    await act(async () => appRouter.back());
    expect(alert.box.title).toBe('Sair sem salvar?');
    expect(alert.box.buttons.map((b) => b.text)).toEqual(['Continuar escrevendo', 'Guardar rascunho', 'Descartar']);
    await alert.press('Guardar rascunho');
    await waitFor(() => expect(router.getPathname()).toBe('/diario'));
    expect(await screen.findByRole('button', { name: 'Retomar rascunho' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Retomar rascunho' }));
    expect(await screen.findByText('Rascunho recuperado')).toBeTruthy();
    expect(screen.getByLabelText('Seu registro').props.value).toBe('Ainda pensando nisso');

    // Descartar o rascunho pede confirmação.
    await fireEvent.press(screen.getByRole('button', { name: 'Descartar rascunho' }));
    expect(alert.box.title).toBe('Descartar rascunho?');
    await alert.press('Descartar');
    await waitFor(() => expect(screen.getByLabelText('Seu registro').props.value).toBe(''));
    expect(await query('SELECT count(*) AS n FROM journal_drafts')).toEqual({ n: 0 });
    alert.spy.mockRestore();
  });

  it('lista agrupada, filtros por categoria, estados vazios e busca', async () => {
    await seed(async (j) => {
      await j.createFromBible({ range: { book: 'PSA', chapter: 23, verseStart: 1, verseEnd: 1 }, quotedText: 'O Senhor é o meu pastor', reflection: '' });
      await j.create({ category: 'gratitude', body: 'Pelo café da manhã.', entryDate: '2026-10-05' });
    });
    await renderRouter(appDir, { initialUrl: '/diario' });
    expect(await screen.findByLabelText('Buscar no Diário')).toBeTruthy();
    expect(await screen.findByText('Hoje')).toBeTruthy();
    expect(screen.getByText('Outubro de 2026')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Versículo, .*Salmo 23:1/ })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Registros livres' }));
    expect(await screen.findByText('Nenhum registro livre')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Gratidão' }));
    expect(await screen.findByRole('button', { name: /^Gratidão, 5 de outubro/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Versículo,/ })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Todos' }));
    await fireEvent.changeText(screen.getByLabelText('Buscar no Diário'), 'Salmos 23');
    await tick(300);
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Gratidão,/ })).toBeNull());
    expect(screen.getByRole('button', { name: /^Versículo,/ })).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Buscar no Diário'), 'xyzwq');
    await tick(300);
    expect(await screen.findByText('Nada encontrado')).toBeTruthy();
  });

  it('registro da Bíblia: citação, edição, abrir no leitor; editar não muda a passagem; excluir confirma', async () => {
    let id = '';
    await seed(async (j) => {
      id = await j.createFromBible({ range: { book: 'ROM', chapter: 8, verseStart: 28, verseEnd: 28 }, quotedText: 'Texto citado congelado', reflection: 'Confio.' });
    });
    const alert = captureAlert();
    const router = await renderRouter(appDir, { initialUrl: `/registro/${id}` });
    expect(await screen.findByText('“Texto citado congelado”')).toBeTruthy();
    expect(screen.getByText('Adicionado durante a leitura da Bíblia.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir Romanos 8:28 na Bíblia' }));
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/ROM/8'));
    await act(async () => appRouter.back());

    await fireEvent.press(await screen.findByRole('button', { name: 'Editar' }));
    await waitFor(() => expect(router.getPathname()).toBe(`/registro/${id}/editar`));
    expect(await screen.findByText('Passagem de origem')).toBeTruthy();
    expect(screen.queryByLabelText('Adicionar passagem bíblica')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Reflexão' }));
    await fireEvent.changeText(screen.getByLabelText('Seu registro'), 'Confio, mesmo sem entender.');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar alterações' }));
    await waitFor(() => expect(router.getPathname()).toBe(`/registro/${id}`));
    expect(await screen.findByText('Confio, mesmo sem entender.')).toBeTruthy();
    expect(screen.getByText('“Texto citado congelado”')).toBeTruthy();
    expect(await query('SELECT category, revision FROM journal_entries WHERE id = ?', [id])).toEqual({ category: 'reflection', revision: 2 });

    await fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));
    expect(alert.box.title).toBe('Excluir registro?');
    await alert.press('Excluir');
    expect(await until(() => query<{ gone: number }>('SELECT deleted_at IS NOT NULL AS gone FROM journal_entries WHERE id = ?', [id]), (r) => r?.gone === 1)).toEqual({ gone: 1 });
    alert.spy.mockRestore();
  });

  it('registro de jornada e de devocional: mostra a origem e volta ao conteúdo', async () => {
    let journeyId = '';
    let devId = '';
    await seed(async (j) => {
      journeyId = await j.upsertFromDevotional({
        source: 'plan',
        sourceRef: 'journey:jornada-conhecendo-jesus/jornada-conhecendo-jesus/02',
        kind: 'reflection',
        body: 'Ele acolhe.',
        range: { book: 'MRK', chapter: 2, verseStart: 1, verseEnd: 12 },
        quotedText: 'x',
      });
      devId = await j.upsertFromDevotional({
        sourceRef: 'dev-004-crescer-na-graca@2026-11-29',
        kind: 'prayer',
        body: 'Senhor, me faz crescer.',
        range: { book: '2PE', chapter: 3, verseStart: 18, verseEnd: 18 },
        quotedText: 'x',
      });
    });
    const router = await renderRouter(appDir, { initialUrl: `/registro/${journeyId}` });
    expect(await screen.findByText('Jornada “Conhecendo Jesus”')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar à jornada' }));
    await waitFor(() => expect(router.getPathname()).toBe('/conteudo/jornada-conhecendo-jesus/etapa/02'));

    await act(async () => appRouter.push(`/registro/${devId}`));
    expect(await screen.findByText('Devocional “Crescer na graça”')).toBeTruthy();
    expect(screen.getByText('Oração · 29 de novembro de 2026')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar ao devocional' }));
    await waitFor(() => expect(router.getPathname()).toBe('/devocional/2026-11-29'));
  });
});
