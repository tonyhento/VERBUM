import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mockDir = mkdtempSync(join(tmpdir(), 'verbum-home-'));
jest.mock('expo-sqlite', () => jest.requireActual('../helpers/appHarness').mockExpoSqlite(mockDir));

/* eslint-disable import/first */
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { CONTENT_VERSION, devotionalForDate } from '@/features/devotional/content';
import { editorialDate } from '@/features/devotional/editorialDate';
import { addDays, startOfWeek } from '@/features/devotional/week';
import { createDevotionalRepository } from '@/repositories/devotionalRepository';
import { createReadingRepository } from '@/repositories/readingRepository';

import { appDir } from '../helpers/appHarness';
import { openNodeDatabase } from '../helpers/nodeSqlite';
/* eslint-enable import/first */

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));

const today = editorialDate();
const userDb = () => openNodeDatabase(join(mockDir, 'verbum-user.db'));

describe('Home (3.2)', () => {
  it('primeiro acesso: saudação pelo horário, calendário da semana e devocional não iniciado', async () => {
    await renderRouter(appDir, { initialUrl: '/' });
    expect(await screen.findByRole('button', { name: 'Começar meu momento' })).toBeTruthy();
    expect(screen.getByRole('header', { name: /^(Bom dia|Boa tarde|Boa noite)!$/ })).toBeTruthy();
    expect(screen.getByRole('header', { name: devotionalForDate(today).title })).toBeTruthy();
    const days = screen.getAllByRole('button', { name: /devocional|dia futuro/ });
    expect(days).toHaveLength(7);
    expect(screen.getByRole('button', { name: /, hoje, devocional não iniciado$/ })).toBeTruthy();
    // Sem histórico bíblico: orientação para começar, nunca uma referência fictícia.
    expect(screen.getByRole('button', { name: 'Abrir a Bíblia' })).toBeTruthy();
    expect(screen.getByText('Reserve alguns minutos com Deus hoje.')).toBeTruthy();
    expect(screen.queryByText(/João 4/)).toBeNull();
    expect(screen.getByRole('button', { name: /^Conhecer as jornadas/ })).toBeTruthy();
  });

  it('mostra estados reais: em andamento, concluído e a última leitura', async () => {
    // Garante que o banco já foi criado e migrado pelo app.
    await renderRouter(appDir, { initialUrl: '/' });
    await screen.findByRole('button', { name: 'Começar meu momento' });

    const db = userDb();
    const devotional = createDevotionalRepository(db, 'guest');
    const yesterday = addDays(today, -1);
    await devotional.open(yesterday, devotionalForDate(yesterday).id, CONTENT_VERSION);
    await devotional.complete(yesterday);
    await devotional.open(today, devotionalForDate(today).id, CONTENT_VERSION);
    await devotional.goTo(today, 'reflection');
    await createReadingRepository(db, 'guest').savePosition('ROM', 8, 28);
    await db.closeAsync();

    const router = await renderRouter(appDir, { initialUrl: '/' });
    expect(await screen.findByRole('button', { name: 'Continuar meu momento' })).toBeTruthy();
    expect(screen.getByLabelText(/Reflexão, atual/)).toBeTruthy();
    expect(screen.getByText('Seu momento de hoje está em andamento.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /, hoje, devocional em andamento$/ })).toBeTruthy();

    const continueReading = screen.getByRole('button', { name: /^Continuar leitura: Romanos 8, versículo 28/ });
    await fireEvent.press(continueReading);
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/ROM/8'));

    // O dia anterior pode estar na semana atual ou na anterior.
    const home = await renderRouter(appDir, { initialUrl: '/' });
    await screen.findByRole('button', { name: 'Continuar meu momento' });
    if (startOfWeek(yesterday) !== startOfWeek(today)) {
      await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }));
    }
    await fireEvent.press(await screen.findByRole('button', { name: /devocional concluído$/ }));
    expect(await screen.findByRole('button', { name: 'Rever devocional' })).toBeTruthy();
    expect(screen.getByLabelText(/, concluído$/)).toBeTruthy();
    expect(screen.getByRole('header', { name: devotionalForDate(yesterday).title })).toBeTruthy();
    expect(home.getPathname()).toBe('/');
  });

  it('dias futuros não podem ser escolhidos e não se avança além da semana atual', async () => {
    await renderRouter(appDir, { initialUrl: '/' });
    await screen.findByRole('button', { name: /meu momento/ });
    const future = screen.queryAllByRole('button', { name: /dia futuro$/ });
    for (const day of future) expect(day.props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByRole('button', { name: 'Próxima semana' }).props.accessibilityState).toMatchObject({
      disabled: true,
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }));
    expect(screen.getByRole('button', { name: 'Próxima semana' }).props.accessibilityState).toMatchObject({
      disabled: false,
    });
  });
});
