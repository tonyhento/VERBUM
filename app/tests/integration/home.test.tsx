import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mockDir = mkdtempSync(join(tmpdir(), 'verbum-home-'));
jest.mock('expo-sqlite', () => jest.requireActual('../helpers/appHarness').mockExpoSqlite(mockDir));

/* eslint-disable import/first */
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { CONTENT_VERSION, devotionalForDate } from '@/features/devotional/content';
import { editorialDate } from '@/features/devotional/editorialDate';
import { createDevotionalRepository } from '@/repositories/devotionalRepository';
import { createReadingRepository } from '@/repositories/readingRepository';
import { formatLongDate } from '@/utils/dates';

import { appDir } from '../helpers/appHarness';
import { openNodeDatabase } from '../helpers/nodeSqlite';
/* eslint-enable import/first */

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));

const today = editorialDate();
const userDb = () => openNodeDatabase(join(mockDir, 'verbum-user.db'));

describe('Home', () => {
  it('primeiro acesso: saudação pelo horário e devocional de hoje, sem data nem calendário (D-042)', async () => {
    await renderRouter(appDir, { initialUrl: '/' });
    expect(await screen.findByRole('button', { name: 'Começar meu momento' })).toBeTruthy();
    expect(screen.getByRole('header', { name: /^(Bom dia|Boa tarde|Boa noite)!$/ })).toBeTruthy();
    expect(screen.getByText('Reserve alguns minutos com Deus hoje.')).toBeTruthy();
    expect(screen.getByRole('header', { name: devotionalForDate(today).title })).toBeTruthy();
    expect(screen.queryByText(new RegExp(formatLongDate(new Date()), 'i'))).toBeNull();
    expect(screen.queryByRole('button', { name: 'Semana anterior' })).toBeNull();
    // Sem histórico bíblico: orientação para começar, nunca uma referência fictícia.
    expect(screen.getByRole('button', { name: 'Abrir a Bíblia' })).toBeTruthy();
    expect(screen.queryByText(/João 4/)).toBeNull();
    expect(screen.getByRole('button', { name: /^Conhecer as jornadas/ })).toBeTruthy();
  });

  it('mostra estados reais: em andamento, última leitura e concluído', async () => {
    // Garante que o banco já foi criado e migrado pelo app.
    await renderRouter(appDir, { initialUrl: '/' });
    await screen.findByRole('button', { name: 'Começar meu momento' });

    let db = userDb();
    const devotional = createDevotionalRepository(db, 'guest');
    await devotional.open(today, devotionalForDate(today).id, CONTENT_VERSION);
    await devotional.goTo(today, 'reflection');
    await createReadingRepository(db, 'guest').savePosition('ROM', 8, 28);
    await db.closeAsync();

    const router = await renderRouter(appDir, { initialUrl: '/' });
    expect(await screen.findByRole('button', { name: 'Continuar meu momento' })).toBeTruthy();
    expect(screen.getByLabelText(/Reflexão, atual/)).toBeTruthy();
    expect(screen.getByText('Seu momento de hoje está em andamento.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: /^Continuar leitura: Romanos 8, versículo 28/ }));
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/ROM/8'));

    db = userDb();
    await createDevotionalRepository(db, 'guest').complete(today);
    await db.closeAsync();

    await renderRouter(appDir, { initialUrl: '/' });
    expect(await screen.findByRole('button', { name: 'Rever devocional' })).toBeTruthy();
    expect(screen.getByLabelText('Devocional de hoje, concluído')).toBeTruthy();
    expect(screen.getByText('Seu momento de hoje está guardado.')).toBeTruthy();
  });
});
