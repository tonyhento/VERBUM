import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mockDir = mkdtempSync(join(tmpdir(), 'verbum-walk-'));
jest.mock('expo-sqlite', () => jest.requireActual('../helpers/appHarness').mockExpoSqlite(mockDir));

/* eslint-disable import/first */
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { router as appRouter } from 'expo-router';

import { migrateUserDatabase } from '@/database/migrations';
import { devotionalForDate } from '@/features/devotional/content';
import { editorialDate } from '@/features/devotional/editorialDate';
import { CATALOG_VERSION, contentSteps } from '@/features/explore/catalog';
import { createContentRepository } from '@/repositories/contentRepository';
import { createDevotionalRepository } from '@/repositories/devotionalRepository';
import { createJournalRepository } from '@/repositories/journalRepository';
import { createReadingRepository } from '@/repositories/readingRepository';

import { appDir } from '../helpers/appHarness';
import { openNodeDatabase } from '../helpers/nodeSqlite';
/* eslint-enable import/first */

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));

const JESUS = 'jornada-conhecendo-jesus';
const today = editorialDate();
const monthTitle = (y: number, m: number) => {
  const l = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 15));
  return l.charAt(0).toUpperCase() + l.slice(1);
};

describe('Caminhada (Etapa 5)', () => {
  it('primeiro acesso: sem dados fictícios, convites discretos e nada negativo', async () => {
    await renderRouter(appDir, { initialUrl: '/caminhada' });
    expect(await screen.findByRole('header', { name: 'Caminhada' })).toBeTruthy();
    expect(screen.getByText('Sua trajetória com a Palavra, no seu ritmo.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Conhecer as jornadas/ })).toBeTruthy();
    expect(screen.getByText(/^Ainda não há atividade registrada nesta semana/)).toBeTruthy();
    expect(screen.getByText('0 de 1.189 capítulos')).toBeTruthy();
    expect(screen.getByText('Marque um capítulo como lido no leitor para começar.')).toBeTruthy();
    const y = Number(today.slice(0, 4));
    const m = Number(today.slice(5, 7));
    expect(screen.getByRole('header', { name: monthTitle(y, m) })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Próximo mês' }).props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByText('Nenhuma atividade registrada neste dia.')).toBeTruthy();
    expect(screen.getByText(/^Quando você concluir uma leitura/)).toBeTruthy();
    expect(screen.queryByText(/sequência|pontos|ranking|perdeu|atrasad/i)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));
    const prev = m === 1 ? monthTitle(y - 1, 12) : monthTitle(y, m - 1);
    expect(await screen.findByRole('header', { name: prev })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Próximo mês' }).props.accessibilityState).toMatchObject({ disabled: false });
  });

  it('com atividade real: semana, calendário, Bíblia, jornada igual ao Início e histórico sem texto pessoal', async () => {
    const db = openNodeDatabase(join(mockDir, 'verbum-user.db'));
    await migrateUserDatabase(db);
    const reading = createReadingRepository(db, 'guest');
    await reading.markCompleted('JHN', 3);
    await reading.markCompleted('JHN', 3);
    const dev = createDevotionalRepository(db, 'guest');
    await dev.open(today, devotionalForDate(today).id, '1');
    await dev.complete(today);
    const entryId = await createJournalRepository(db, 'guest').create({ category: 'prayer', title: 'Particular', body: 'Texto só meu' });
    const content = createContentRepository(db, 'guest');
    const steps = contentSteps('journey', JESUS);
    await content.start('journey', JESUS, CATALOG_VERSION, steps[0]!);
    await content.completeStep('journey', JESUS, steps[0]!, steps);
    await content.setCurrentStep('journey', JESUS, steps[1]!);
    await db.closeAsync();

    const router = await renderRouter(appDir, { initialUrl: '/caminhada' });
    expect((await screen.findAllByText('Conhecendo Jesus')).length).toBeGreaterThan(0);
    expect(screen.getByText('Etapa 2 de 7 · Jesus acolhe quem precisa')).toBeTruthy();
    expect(screen.getByText('1 capítulo lido')).toBeTruthy();
    expect(screen.getByText('1 devocional concluído')).toBeTruthy();
    expect(screen.getByText('1 oração registrada')).toBeTruthy();
    expect(screen.getByText('1 etapa de jornada')).toBeTruthy();
    expect(screen.getByText('1 de 1.189 capítulos')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Jornada: Conhecendo Jesus\. Em andamento · 1 de 7 etapas/ })).toBeTruthy();

    // Hoje no calendário: 4 atividades, listadas abaixo.
    const day = Number(today.slice(8));
    expect(screen.getByRole('button', { name: new RegExp(`, ${day}, hoje, 4 atividades$`) })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Capítulo lido, João 3/ }).length).toBeGreaterThan(0);
    // Nenhum texto do Diário no histórico.
    expect(screen.queryByText(/Particular|Texto só meu/)).toBeNull();
    await fireEvent.press(screen.getAllByRole('button', { name: /^Registro no Diário/ })[0]!);
    await waitFor(() => expect(router.getPathname()).toBe(`/registro/${entryId}`));
    expect(await screen.findByText('Texto só meu')).toBeTruthy();

    await act(async () => appRouter.push('/caminhada-biblia'));
    expect(await screen.findByRole('button', { name: 'João: 1 de 21 capítulos lidos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Obadias: 0 de 1 capítulos lidos' })).toBeTruthy();

    // O Início mostra a mesma jornada principal.
    await act(async () => appRouter.push('/'));
    expect(await screen.findByText('Etapa 2 de 7 · Jesus acolhe quem precisa')).toBeTruthy();

    await act(async () => appRouter.push('/caminhada-historico'));
    expect(await screen.findByRole('button', { name: /^Devocional concluído, / })).toBeTruthy();
    expect(screen.queryByText(/Particular|Texto só meu/)).toBeNull();
  });
});
