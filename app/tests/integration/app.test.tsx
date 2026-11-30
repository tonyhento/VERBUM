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

// eslint-disable-next-line import/first
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

const appDir = resolve(__dirname, '../../src/app');

afterAll(() => rmSync(mockDir, { recursive: true, force: true }));
beforeEach(() => {
  mockState.failOpen = false;
});

const tabs = ['Início', 'Bíblia', 'Explorar', 'Diário', 'Caminhada'];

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

  it('mostra as cinco abas com rótulo, ícone e estado selecionado', async () => {
    await renderRouter(appDir, { initialUrl: '/' });
    const tabButtons = await screen.findAllByRole('tab');
    expect(tabButtons.map((t) => t.props.accessibilityLabel)).toEqual(tabs);
    expect(screen.getByRole('tab', { name: 'Início', selected: true })).toBeTruthy();
    // Ícones são decorativos (o rótulo da aba é o nome acessível), por isso ficam
    // ocultos para leitores de tela — mas precisam estar desenhados.
    for (const route of ['index', 'biblia', 'explorar', 'diario', 'caminhada']) {
      const icon = screen.getByTestId(`tab-icon-${route}`, { includeHiddenElements: true });
      expect(icon).toBeTruthy();
    }
  });

  it('navega entre as cinco abas', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/' });
    await screen.findAllByRole('tab');
    const expected: [string, string, RegExp][] = [
      ['Bíblia', '/biblia', /Suas marcações/],
      ['Explorar', '/explorar', /Encontre uma leitura guiada/],
      ['Diário', '/diario', /Seu diário está em branco/],
      ['Caminhada', '/caminhada', /Sua trajetória com a Palavra/],
      ['Início', '/', /Devocional de hoje/],
    ];
    for (const [label, path, content] of expected) {
      await fireEvent.press(screen.getByRole('tab', { name: label }));
      await waitFor(() => expect(router.getPathname()).toBe(path));
      expect(await screen.findByText(content)).toBeTruthy();
      expect(screen.getByRole('tab', { name: label, selected: true })).toBeTruthy();
    }
  });

  it('abre o perfil pelo avatar e chega às rotas de configurações e de entrada', async () => {
    const router = await renderRouter(appDir, { initialUrl: '/' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Abrir perfil' }));
    await waitFor(() => expect(router.getPathname()).toBe('/perfil'));
    expect(await screen.findByText('Visitante')).toBeTruthy();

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
    expect(screen.getAllByText('Nenhum ainda')).toHaveLength(2);
    expect(screen.getByText('Nenhuma ainda')).toBeTruthy();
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
});
