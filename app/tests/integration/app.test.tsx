import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const mockAsset = resolve(__dirname, '../../assets/db/bible-blivre-2018.db');
const mockDir = mkdtempSync(join(tmpdir(), 'verbum-app-'));
const mockState = { failOpen: false };

// expo-sqlite simulado sobre arquivos SQLite reais (ver tests/helpers/nodeSqlite.ts).
jest.mock('expo-sqlite', () => {
  const fs = jest.requireActual<typeof import('node:fs')>('node:fs');
  const path = jest.requireActual<typeof import('node:path')>('node:path');
  const { openNodeDatabase } =
    jest.requireActual<typeof import('../helpers/nodeSqlite')>('../helpers/nodeSqlite');
  return {
    importDatabaseFromAssetAsync: jest.fn(async (name: string) => {
      const target = path.join(mockDir, name);
      if (!fs.existsSync(target)) fs.copyFileSync(mockAsset, target);
    }),
    openDatabaseAsync: jest.fn(async (name: string) => {
      if (mockState.failOpen) throw new Error('disco indisponível (simulado)');
      return openNodeDatabase(path.join(mockDir, name));
    }),
  };
});

/* eslint-disable import/first */
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { router as appRouter } from 'expo-router';
/* eslint-enable import/first */

const appDir = resolve(__dirname, '../../src/app');

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));
beforeEach(() => {
  mockState.failOpen = false;
});

const tabs = ['Início', 'Bíblia', 'Perfil'];

describe('aplicativo (rotas reais, bancos SQLite reais)', () => {
  it('inicia, abre os bancos e mostra o devocional do dia no Início', async () => {
    await renderRouter(appDir, { initialUrl: '/' });
    expect(await screen.findByRole('button', { name: 'Começar meu momento' })).toBeTruthy();
    expect(screen.getByText('Devocional de hoje')).toBeTruthy();
  });

  it.each(['exp://192.168.0.10:8081', undefined])(
    'abre no Início pelo endereço do Expo Go (%s)',
    async (initialUrl) => {
      const router = await renderRouter(appDir, initialUrl ? { initialUrl } : {});
      expect(await screen.findByText('Devocional de hoje')).toBeTruthy();
      expect(router.getPathname()).toBe('/');
    },
  );

  it('"Continuar sem conta" leva ao Início mesmo sem tela anterior', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/entrar' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Continuar sem conta' }));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(await screen.findByText('Devocional de hoje')).toBeTruthy();
  });

  it('mostra as três abas (D-058) com rótulo, ícone e estado selecionado', async () => {
    await renderRouter(appDir, { initialUrl: '/' });
    const tabButtons = await screen.findAllByRole('tab');
    expect(tabButtons.map((t) => t.props.accessibilityLabel)).toEqual(tabs);
    expect(screen.getByRole('tab', { name: 'Início', selected: true })).toBeTruthy();
    // Ícones são decorativos (o rótulo da aba é o nome acessível), por isso ficam
    // ocultos para leitores de tela — mas precisam estar desenhados.
    for (const route of ['index', 'biblia', 'perfil']) {
      const icon = screen.getByTestId(`tab-icon-${route}`, { includeHiddenElements: true });
      expect(icon).toBeTruthy();
    }
    // o acesso ao perfil é a aba; o avatar do cabeçalho saiu
    expect(screen.queryByRole('button', { name: 'Abrir perfil' })).toBeNull();
  });

  it('navega entre as três abas', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/' });
    await screen.findAllByRole('tab');
    const expected: [string, string, RegExp][] = [
      ['Bíblia', '/biblia', /Antigo Testamento/],
      ['Perfil', '/perfil', /Suas marcações/],
      ['Início', '/', /Devocional de hoje/],
    ];
    for (const [label, path, content] of expected) {
      await fireEvent.press(screen.getByRole('tab', { name: label }));
      await waitFor(() => expect(router.getPathname()).toBe(path));
      expect(await screen.findByText(content)).toBeTruthy();
      expect(screen.getByRole('tab', { name: label, selected: true })).toBeTruthy();
    }
  });

  it('Perfil abre Diário, Caminhada e Explorar como telas próprias, com voltar', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/perfil' });
    const destinations: [RegExp, string, RegExp][] = [
      [/^Diário,/, '/diario', /Seu diário está em branco/],
      [/^Caminhada,/, '/caminhada', /Sua trajetória com a Palavra/],
      [/^Explorar,/, '/explorar', /Encontre uma leitura guiada/],
    ];
    for (const [name, path, content] of destinations) {
      await fireEvent.press(await screen.findByRole('button', { name }));
      await waitFor(() => expect(router.getPathname()).toBe(path));
      expect(await screen.findByText(content)).toBeTruthy();
      // fora das abas: sem barra de abas, com voltar ao Perfil
      expect(screen.queryAllByRole('tab')).toHaveLength(0);
      await act(async () => appRouter.back());
      await waitFor(() => expect(router.getPathname()).toBe('/perfil'));
    }
  });

  it('Perfil reúne guardados da Bíblia, conta e configurações', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/' });
    await fireEvent.press(await screen.findByRole('tab', { name: 'Perfil' }));
    await waitFor(() => expect(router.getPathname()).toBe('/perfil'));
    expect(await screen.findByText('Visitante')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Favoritos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Grifos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Anotações' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Configurações' }));
    await waitFor(() => expect(router.getPathname()).toBe('/configuracoes'));

    await renderRouter(appDir, { initialUrl: '/entrar' });
    expect(await screen.findByText(/Um momento/)).toBeTruthy();
    // sem Supabase configurado (ambiente de teste): só o modo visitante, sem simular login
    expect(screen.queryByRole('button', { name: /Continuar com Google/ })).toBeNull();
    expect(
      screen.getByText(/Entrar com uma conta ainda não está disponível nesta versão/),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Continuar sem conta' })).toBeTruthy();
  });

  it('mostra erro amigável e permite tentar de novo se o banco não abrir', async () => {
    mockState.failOpen = true;
    await renderRouter(appDir, { initialUrl: '/' });
    expect(await screen.findByText('Não foi possível abrir o VERBUM')).toBeTruthy();
    mockState.failOpen = false;
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Devocional de hoje')).toBeTruthy();
  });

  it('biblioteca: estados iniciais reais, testamentos e livros', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/biblia' });
    expect(await screen.findByText(/Escolha um livro abaixo para começar/)).toBeTruthy();
    // D-065: as marcações ficam só no Perfil.
    expect(screen.queryByText('Suas marcações')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Favoritos/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Gênesis, 50 capítulos' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Mateus/ })).toBeNull();

    await fireEvent.press(screen.getByRole('radio', { name: 'Novo Testamento' }));
    expect(await screen.findByRole('button', { name: 'Mateus, 28 capítulos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apocalipse, 22 capítulos' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Apocalipse, 22 capítulos' }));
    await waitFor(() => expect(router.getPathname()).toBe('/livro/REV'));
    expect(await screen.findByRole('button', { name: 'Capítulo 22' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Capítulo 23' })).toBeNull();
  });

  // Por último: abre o leitor e grava a posição de leitura.
  it('Perfil (D-065): cabeçalho com voltar, Suas marcações e Conheça a Lumi até Salmos 119:105', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/' });
    await fireEvent.press(await screen.findByRole('tab', { name: 'Perfil' }));
    await waitFor(() => expect(router.getPathname()).toBe('/perfil'));
    expect(await screen.findByRole('header', { name: 'Perfil' })).toBeTruthy();
    expect(screen.queryByText('Seu espaço pessoal no VERBUM.')).toBeNull();
    expect(screen.queryByText('Guardados')).toBeNull();
    expect(screen.getByText('Suas marcações')).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Conheça a Lumi, A história da ovelhinha do VERBUM' }),
    );
    await waitFor(() => expect(router.getPathname()).toBe('/lumi'));
    expect(await screen.findByText(/Esta é a Lumi, a ovelhinha do VERBUM/)).toBeTruthy();
    expect(screen.getByRole('header', { name: 'O Bom Pastor e a luz da Palavra' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Onde você encontra a Lumi' })).toBeTruthy();
    // apresentação opcional: fora das abas
    expect(screen.queryAllByRole('tab')).toHaveLength(0);

    await fireEvent.press(screen.getByRole('button', { name: 'Ler Salmos 119:105' }));
    await waitFor(() => expect(router.getPathname()).toBe('/leitura/PSA/119'));
    expect(router.getSearchParams()).toMatchObject({ verse: '105' });
  });
});
