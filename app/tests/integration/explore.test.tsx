import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mockDir = mkdtempSync(join(tmpdir(), 'verbum-explore-'));
jest.mock('expo-sqlite', () => jest.requireActual('../helpers/appHarness').mockExpoSqlite(mockDir));

/* eslint-disable import/first */
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { appDir } from '../helpers/appHarness';
import { openNodeDatabase } from '../helpers/nodeSqlite';
import { until } from '../helpers/until';
/* eslint-enable import/first */

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));

async function query<T>(sql: string, params: (string | number)[] = []): Promise<T | null> {
  const db = openNodeDatabase(join(mockDir, 'verbum-user.db'));
  const row = await db.getFirstAsync<T>(sql, params);
  await db.closeAsync();
  return row;
}

const JESUS = 'jornada-conhecendo-jesus';

describe('Explorar (Etapa 4)', () => {
  it('mostra busca, salvos, as quatro categorias, destaque e seções com conteúdo real', async () => {
    await renderRouter(appDir, { initialUrl: '/explorar' });
    expect(await screen.findByRole('header', { name: 'Explorar' })).toBeTruthy();
    expect(screen.getByText('Encontre uma leitura guiada para o seu momento.')).toBeTruthy();
    expect(screen.getByRole('search', { name: 'Buscar jornadas, estudos e devocionais' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Seus salvos, 0 conteúdos' })).toBeTruthy();
    for (const c of ['Jornadas, 3 conteúdos', 'Estudos, 2 conteúdos', 'Planos, 1 conteúdo', 'Devocionais, 30 conteúdos']) {
      expect(screen.getByRole('button', { name: c })).toBeTruthy();
    }
    expect(screen.getByText('Comece por aqui')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Jornada: Conhecendo Jesus\. 7 etapas\./ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Estudo: Como ler a Bíblia\. 3 lições\./ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Plano: Bíblia em um ano\. 365 dias\./ })).toBeTruthy();
  });

  it('jornada: começar, abrir etapa com a passagem do banco e concluir explicitamente', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/categoria/jornadas' });
    await fireEvent.press(await screen.findByRole('button', { name: /^Jornada: Conhecendo Jesus\./ }));
    await waitFor(() => expect(router.getPathname()).toBe(`/conteudo/${JESUS}`));
    expect(await screen.findByRole('header', { name: 'Conhecendo Jesus' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Etapa \d: / })).toHaveLength(7);

    await fireEvent.press(screen.getByRole('button', { name: 'Começar jornada' }));
    await waitFor(() => expect(router.getPathname()).toBe(`/conteudo/${JESUS}/etapa/01`));
    expect(await screen.findByRole('header', { name: 'O chamado dos discípulos' })).toBeTruthy();
    expect(screen.getByText('Marcos 1:14–20')).toBeTruthy();
    expect(await screen.findByRole('button', { name: /^Versículo 14\. Depois que João foi preso/ })).toBeTruthy();
    expect(screen.getByText('Que resposta os primeiros discípulos deram ao chamado de Jesus?')).toBeTruthy();

    // Abrir não conclui.
    expect(await query('SELECT count(*) AS n FROM content_step_completions')).toEqual({ n: 0 });
    const enrolled = await until(
      () => query<{ status: string; is_primary: number }>("SELECT status, is_primary FROM content_enrollments WHERE content_id = ?", [JESUS]),
      (r) => r !== null,
    );
    expect(enrolled).toEqual({ status: 'active', is_primary: 1 });

    // Reflexão opcional no Diário, ligada à etapa.
    await fireEvent.changeText(screen.getByLabelText('Sua resposta (opcional)'), 'Deixaram as redes.');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Diário' }));
    const entry = await until(
      () => query<{ source: string; source_ref: string }>("SELECT source, source_ref FROM journal_entries WHERE source = 'plan'"),
      (r) => r !== null,
    );
    expect(entry).toEqual({ source: 'plan', source_ref: `journey:${JESUS}/${JESUS}/01` });

    await fireEvent.press(screen.getByRole('button', { name: 'Concluir etapa' }));
    await waitFor(() => expect(router.getPathname()).toBe(`/conteudo/${JESUS}/etapa/02`));
    expect(
      await until(() => query<{ n: number }>('SELECT count(*) AS n FROM content_step_completions'), (r) => r?.n === 1),
    ).toEqual({ n: 1 });
  });

  it('Início mostra a jornada principal com a etapa atual e o progresso real', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/' });
    expect(await screen.findByText('Jornada em andamento')).toBeTruthy();
    expect(screen.getByText('Conhecendo Jesus')).toBeTruthy();
    expect(screen.getByText('Etapa 2 de 7 · Jesus acolhe quem precisa')).toBeTruthy();
    expect(screen.getByLabelText('1 de 7 etapas concluídas')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar jornada' }));
    await waitFor(() => expect(router.getPathname()).toBe(`/conteudo/${JESUS}`));
  });

  it('pausar mantém o progresso; encerrar pede confirmação e mantém as etapas', async () => {
    let confirm: (() => void) | undefined;
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      confirm = buttons?.find((b) => b.style === 'destructive')?.onPress as (() => void) | undefined;
    });
    await renderRouter(appDir, { initialUrl: `/conteudo/${JESUS}` });
    await fireEvent.press(await screen.findByRole('button', { name: 'Pausar' }));
    expect(await screen.findByRole('button', { name: 'Retomar' })).toBeTruthy();
    expect(screen.getByText('1 de 7 etapas concluídas')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Encerrar' }));
    expect(alertSpy).toHaveBeenCalledWith('Encerrar jornada?', expect.stringMatching(/continuam guardados/), expect.any(Array));
    await act(async () => confirm?.());
    expect(await screen.findByRole('button', { name: 'Começar de novo' })).toBeTruthy();
    expect(await query('SELECT count(*) AS n FROM content_step_completions WHERE deleted_at IS NULL')).toEqual({ n: 1 });
    expect(await query("SELECT count(*) AS n FROM journal_entries WHERE source = 'plan'")).toEqual({ n: 1 });
    alertSpy.mockRestore();

    // Sem jornada principal, o Início volta ao convite.
    await renderRouter(appDir, { initialUrl: '/' });
    expect(await screen.findByRole('button', { name: /^Conhecer as jornadas/ })).toBeTruthy();
  });

  it('plano: começar, marcar leitura explicitamente; dias seguintes só para consulta', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/plano/plano-biblia-em-um-ano' });
    expect(await screen.findByRole('header', { name: 'Bíblia em um ano' })).toBeTruthy();
    expect(screen.getByText(/0 de 365 dias concluídos/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Começar plano' }));
    await waitFor(() => expect(router.getPathname()).toBe('/plano/plano-biblia-em-um-ano/dia/1'));
    expect(await screen.findByText('0 de 3 capítulos lidos')).toBeTruthy();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Marcar Gênesis 1 como lido' }));
    expect(await screen.findByText('1 de 3 capítulos lidos')).toBeTruthy();
    expect(await query("SELECT step_id FROM content_step_completions WHERE content_kind = 'plan'")).toEqual({ step_id: 'GEN.1' });

    await fireEvent.press(screen.getByRole('button', { name: 'Ler Gênesis 2' }));
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/GEN/2'));
    // Ler no leitor não conta como leitura do plano.
    expect(await query("SELECT count(*) AS n FROM content_step_completions WHERE content_kind = 'plan'")).toEqual({ n: 1 });

    await renderRouter(appDir, { initialUrl: '/plano/plano-biblia-em-um-ano/dia/3' });
    expect(await screen.findByText('Para marcar estes capítulos, conclua primeiro o dia 1.')).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('busca local por título e livro, e estado sem resultados', async () => {
    await renderRouter(appDir, { initialUrl: '/explorar-busca' });
    await fireEvent.changeText(await screen.findByLabelText('Buscar em Explorar'), 'Marcos');
    expect(await screen.findByRole('button', { name: /^Jornada: Conhecendo Jesus\./ })).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Buscar em Explorar'), 'graca');
    expect(await screen.findByRole('button', { name: /^Devocional: Crescer na graça\./ })).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Buscar em Explorar'), 'xyzwq');
    expect(await screen.findByRole('header', { name: 'Nada encontrado' })).toBeTruthy();
  });

  it('salvar e remover conteúdo; salvar não inicia', async () => {
    await renderRouter(appDir, { initialUrl: '/conteudo/estudo-a-luz-em-joao' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Salvar A luz em João' }));
    await until(() => query<{ n: number }>('SELECT count(*) AS n FROM saved_content WHERE deleted_at IS NULL'), (r) => r?.n === 1);
    expect(await query("SELECT count(*) AS n FROM content_enrollments WHERE content_id = 'estudo-a-luz-em-joao'")).toEqual({ n: 0 });

    await renderRouter(appDir, { initialUrl: '/salvos' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Remover estudo A luz em João dos salvos' }));
    expect(await screen.findByRole('header', { name: 'Nada salvo ainda' })).toBeTruthy();
  });

  it('devocional pelo catálogo: conclui a leitura sem marcar o devocional diário', async () => {
    await renderRouter(appDir, { initialUrl: '/categoria/devocionais' });
    await fireEvent.changeText(await screen.findByLabelText('Buscar devocionais'), 'graça');
    await fireEvent.press(await screen.findByRole('button', { name: /^Devocional: Crescer na graça\./ }));
    expect(await screen.findByText(/^Palavra · 1 de 4$/)).toBeTruthy();
    for (const next of ['Leitura', 'Reflexão', 'Oração']) {
      await fireEvent.press(await screen.findByRole('button', { name: `Continuar para ${next}` }));
      expect(await screen.findByText(new RegExp(`^${next} · \\d de 4$`))).toBeTruthy();
    }
    await fireEvent.press(screen.getByRole('button', { name: 'Concluir meu momento' }));
    expect(await screen.findByRole('header', { name: 'Leitura guardada' })).toBeTruthy();
    expect(
      await until(
        () => query<{ status: string }>("SELECT status FROM content_enrollments WHERE content_kind = 'devotional'"),
        (r) => r?.status === 'completed',
      ),
    ).toEqual({ status: 'completed' });
    expect(await query('SELECT count(*) AS n FROM devotional_sessions')).toEqual({ n: 0 });
  });

  it('Diário mostra a origem dos registros vindos de Explorar', async () => {
    await renderRouter(appDir, { initialUrl: '/diario' });
    // Etapa 5: cartão com a categoria e o conteúdo de origem.
    expect(await screen.findByRole('button', { name: /^Reflexão, .*Jornada “Conhecendo Jesus”/ })).toBeTruthy();
  });
});
