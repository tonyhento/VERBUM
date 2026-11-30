import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mockDir = mkdtempSync(join(tmpdir(), 'verbum-actions-'));
jest.mock('expo-sqlite', () => jest.requireActual('../helpers/appHarness').mockExpoSqlite(mockDir));

/* eslint-disable import/first */
import * as Clipboard from 'expo-clipboard';
import { router as appRouter } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, Share } from 'react-native';

import { appDir } from '../helpers/appHarness';
import { openNodeDatabase } from '../helpers/nodeSqlite';
import { until } from '../helpers/until';
/* eslint-enable import/first */

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));

const userDb = () => openNodeDatabase(join(mockDir, 'verbum-user.db'));
const verse = (n: number) => screen.getByRole('button', { name: new RegExp(`^Versículo ${n}\\.`) });

async function openJohn3() {
  const router = await renderRouter(appDir, { initialUrl: '/leitura/JHN/3' });
  expect(await screen.findByRole('header', { name: 'João 3' })).toBeTruthy();
  return router;
}

describe('ações do versículo (2.3)', () => {
  it('seleciona um trecho consecutivo, copia e compartilha com a referência', async () => {
    const shareSpy = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await openJohn3();
    await fireEvent.press(verse(16));
    await fireEvent.press(verse(17));
    expect(verse(16).props.accessibilityLabel).toMatch(/selecionado/);
    expect(verse(17).props.accessibilityLabel).toMatch(/selecionado/);

    await fireEvent.press(screen.getByRole('button', { name: 'Copiar' }));
    await waitFor(() => expect(Clipboard.setStringAsync).toHaveBeenCalled());
    const copied = jest.mocked(Clipboard.setStringAsync).mock.calls.at(-1)?.[0] ?? '';
    expect(copied).toMatch(/^“Porque Deus amou ao mundo/);
    expect(copied).toMatch(/— João 3:16–17 \(BLIVRE\)$/);
    expect(await screen.findByText('Trecho copiado')).toBeTruthy();

    // A cópia encerra a seleção; seleciona-se só o 16 para compartilhar.
    await waitFor(() => expect(verse(16).props.accessibilityLabel).not.toMatch(/selecionado/));
    await fireEvent.press(verse(16));
    await fireEvent.press(screen.getByRole('button', { name: 'Compartilhar' }));
    await waitFor(() => expect(shareSpy).toHaveBeenCalled());
    const content = shareSpy.mock.calls.at(-1)?.[0] as { message?: string } | undefined;
    expect(content?.message).toMatch(/João 3:16 \(BLIVRE\)$/);
    shareSpy.mockRestore();
  });

  it('grifa, troca a cor e remove o grifo sem afetar favorito e anotação', async () => {
    await openJohn3();
    await fireEvent.press(verse(3));
    await fireEvent.press(screen.getByRole('radio', { name: 'Grifar em amarelo' }));
    await waitFor(() => expect(verse(3).props.accessibilityLabel).toMatch(/grifado em amarelo/));

    // A seleção continua aberta depois de grifar: troca-se a cor diretamente.
    await fireEvent.press(screen.getByRole('radio', { name: 'Grifar em lavanda' }));
    await waitFor(() => expect(verse(3).props.accessibilityLabel).toMatch(/grifado em lavanda/));

    await fireEvent.press(screen.getByRole('button', { name: 'Favoritar' }));
    await waitFor(() => expect(verse(3).props.accessibilityLabel).toMatch(/favorito/));

    await fireEvent.press(verse(3));
    await fireEvent.press(screen.getByRole('button', { name: 'Anotar' }));
    await fireEvent.changeText(await screen.findByLabelText('Texto da anotação'), 'Nascer de novo.');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar anotação' }));
    await waitFor(() => expect(verse(3).props.accessibilityLabel).toMatch(/com anotação/));

    await fireEvent.press(verse(3));
    await fireEvent.press(screen.getByRole('button', { name: 'Remover grifo' }));
    await waitFor(() => expect(verse(3).props.accessibilityLabel).not.toMatch(/grifado/));
    expect(verse(3).props.accessibilityLabel).toMatch(/favorito/);
    expect(verse(3).props.accessibilityLabel).toMatch(/com anotação/);

    const db = userDb();
    expect(
      await db.getFirstAsync(
        "SELECT color, deleted_at IS NOT NULL AS removed FROM highlights WHERE book = 'JHN' AND chapter = 3 AND verse = 3",
      ),
    ).toEqual({ color: 'lavender', removed: 1 });
    expect(
      await db.getFirstAsync(
        "SELECT translation_id FROM favorites WHERE book = 'JHN' AND chapter = 3 AND verse = 3 AND deleted_at IS NULL",
      ),
    ).toEqual({ translation_id: 'BLIVRE-2018' });
    await db.closeAsync();
  });

  it('cria, edita e exclui uma anotação de um trecho', async () => {
    let confirm: (() => void) | undefined;
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      confirm = buttons?.find((b) => b.style === 'destructive')?.onPress as (() => void) | undefined;
    });
    await openJohn3();
    await fireEvent.press(verse(5));
    await fireEvent.press(verse(6));
    await fireEvent.press(screen.getByRole('button', { name: 'Anotar' }));
    await fireEvent.changeText(await screen.findByLabelText('Texto da anotação'), 'Água e Espírito.');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar anotação' }));
    await waitFor(() => expect(verse(6).props.accessibilityLabel).toMatch(/com anotação/));

    await fireEvent.press(verse(5));
    await fireEvent.press(verse(6));
    await fireEvent.press(await screen.findByRole('button', { name: 'Editar anotação' }));
    const input = await screen.findByLabelText('Texto da anotação');
    expect(input.props.value).toBe('Água e Espírito.');
    await fireEvent.changeText(input, 'Água e Espírito (editada).');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar anotação' }));

    const db = userDb();
    const edited = await until(
      () =>
        db.getFirstAsync<{ body: string }>(
          "SELECT body, verse_start, verse_end FROM verse_notes WHERE book = 'JHN' AND chapter = 3 AND verse_start = 5 AND deleted_at IS NULL",
        ),
      (row) => row?.body === 'Água e Espírito (editada).',
    );
    expect(edited).toEqual({ body: 'Água e Espírito (editada).', verse_start: 5, verse_end: 6 });

    await fireEvent.press(verse(5));
    await fireEvent.press(verse(6));
    await fireEvent.press(await screen.findByRole('button', { name: 'Editar anotação' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Excluir anotação' }));
    expect(alertSpy).toHaveBeenCalledWith('Excluir anotação?', expect.any(String), expect.any(Array));
    await act(async () => confirm?.());
    await waitFor(() => expect(verse(6).props.accessibilityLabel).not.toMatch(/com anotação/));
    expect(
      await db.getFirstAsync(
        "SELECT count(*) AS n FROM verse_notes WHERE book = 'JHN' AND chapter = 3 AND verse_start = 5 AND deleted_at IS NULL",
      ),
    ).toEqual({ n: 0 });
    await db.closeAsync();
    alertSpy.mockRestore();
  });

  it('adiciona ao Diário e o registro aparece no Diário com citação e edição', async () => {
    const router = await openJohn3();
    await fireEvent.press(verse(16));
    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar ao Diário' }));
    await fireEvent.changeText(await screen.findByLabelText('Sua reflexão (opcional)'), 'Amor que se doa.');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Diário' }));

    const db = userDb();
    const entry = await until(
      () => db.getFirstAsync<{ body: string }>("SELECT body FROM journal_entries WHERE source = 'bible'"),
      (row) => row !== null,
    );
    expect(entry).toEqual({ body: 'Amor que se doa.' });
    const ref = await db.getFirstAsync<{ translation_id: string; quoted_text: string; owner_id: string }>(
      'SELECT translation_id, quoted_text, owner_id FROM journal_entry_refs',
    );
    expect(ref?.translation_id).toBe('BLIVRE-2018');
    expect(ref?.owner_id).toBe('guest');
    expect(ref?.quoted_text).toMatch(/^Porque Deus amou ao mundo/);
    await db.closeAsync();

    await act(() => appRouter.push('/diario'));
    // Etapa 5: o cartão mostra a categoria (Versículo), a data, a passagem e o texto.
    await fireEvent.press(await screen.findByRole('button', { name: /^Versículo, .*João 3:16\. Amor que se doa\./ }));
    await waitFor(() => expect(router.getPathname()).toMatch(/^\/registro\//));
    expect(await screen.findByText('Amor que se doa.')).toBeTruthy();
    expect(screen.getByText('“Porque Deus amou ao mundo', { exact: false })).toBeTruthy();
    expect(screen.getAllByText('Bíblia Livre (BLIVRE), 2018').length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir João 3:16 na Bíblia' }));
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/JHN/3'));
  });
});

describe('listas pessoais (2.3)', () => {
  it('mostram estados vazios honestos quando não há registros', async () => {
    // O único grifo criado acima foi removido; a lista precisa ficar vazia, sem registros fictícios.
    await renderRouter(appDir, { initialUrl: '/grifos' });
    expect(await screen.findByRole('header', { name: 'Nenhum grifo ainda' })).toBeTruthy();
  });

  it('favoritos e anotações listam os registros e abrem a passagem', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/favoritos' });
    await fireEvent.press(await screen.findByRole('button', { name: /^João 3:3\. / }));
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/JHN/3'));

    await act(() => appRouter.push('/anotacoes'));
    expect(await screen.findByRole('button', { name: /^João 3:3\. Nascer de novo\./ })).toBeTruthy();
    expect(screen.queryByText('Água e Espírito (editada).')).toBeNull();
  });
});
