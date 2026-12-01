import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

import { EmptyState, Mascot } from '@/components';
import { MASCOT_LAYERS } from '@/components/mascot/layers';
import { MASCOT_POSES, type MascotPose } from '@/components/mascot/poses';
import { ThemeProvider } from '@/theme';

const renderWithTheme = (ui: ReactElement) =>
  render(<ThemeProvider preference="light">{ui}</ThemeProvider>);

const POSES = Object.keys(MASCOT_POSES) as MascotPose[];

function mockReducedMotion(enabled: boolean) {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(enabled);
}

/** Deixa a promessa de "Reduzir movimento" resolver antes de conferir. */
const settle = () => act(async () => {});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Mascote (D-060)', () => {
  it('tem as 7 poses e toda camada usada existe no arquivo gerado', () => {
    expect(POSES.sort()).toEqual(
      ['boas-vindas', 'busca', 'caminhada', 'concluido', 'diario', 'offline', 'salvos'].sort(),
    );
    for (const pose of POSES) {
      for (const layer of MASCOT_POSES[pose]) {
        expect(MASCOT_LAYERS[layer.name]).toMatch(/^<svg[^>]+viewBox="0 0 420 420"/);
      }
    }
  });

  it('cada camada animada tem quadros-chave coerentes', () => {
    for (const pose of POSES) {
      for (const { motion } of MASCOT_POSES[pose]) {
        if (!motion) continue;
        const frames = motion.mode === 'pingpong' ? [0, 1] : motion.frames;
        expect(frames?.[0]).toBe(0);
        expect(frames?.[frames.length - 1]).toBe(1);
        for (const track of [
          motion.rotate,
          motion.translateX,
          motion.translateY,
          motion.scaleX,
          motion.scaleY,
          motion.opacity,
        ]) {
          if (track) expect(track).toHaveLength(frames?.length ?? 0);
        }
      }
    }
  });

  it.each(POSES)('pose %s renderiza e anima as camadas com movimento', async (pose) => {
    mockReducedMotion(false);
    const loop = jest.spyOn(Animated, 'loop');
    await renderWithTheme(<Mascot pose={pose} />);
    await settle();
    expect(screen.getByTestId(`mascot-${pose}`, { includeHiddenElements: true })).toBeTruthy();
    const animated = MASCOT_POSES[pose].filter((l) => l.motion).length;
    expect(animated).toBeGreaterThan(0);
    expect(loop).toHaveBeenCalledTimes(animated);
  });

  it('com "Reduzir movimento" ligado, fica parada e não pula ao toque', async () => {
    mockReducedMotion(true);
    const loop = jest.spyOn(Animated, 'loop');
    const timing = jest.spyOn(Animated, 'timing');
    await renderWithTheme(<Mascot pose="boas-vindas" />);
    await settle();
    await fireEvent.press(
      screen.getByTestId('mascot-boas-vindas', { includeHiddenElements: true }),
    );
    expect(loop).not.toHaveBeenCalled();
    expect(timing).not.toHaveBeenCalled();
  });

  it('o toque dá um pulinho', async () => {
    mockReducedMotion(false);
    await renderWithTheme(<Mascot pose="salvos" />);
    await settle();
    const timing = jest.spyOn(Animated, 'timing');
    await fireEvent.press(screen.getByTestId('mascot-salvos', { includeHiddenElements: true }));
    expect(timing).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ duration: 700 }),
    );
  });

  it('é decorativa: fica fora da árvore de acessibilidade', async () => {
    mockReducedMotion(false);
    await renderWithTheme(<Mascot pose="diario" />);
    await settle();
    const node = screen.getByTestId('mascot-diario', { includeHiddenElements: true });
    expect(node.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(node.props.accessibilityElementsHidden).toBe(true);
  });

  it('EmptyState mostra a ovelha da pose pedida junto do título', async () => {
    mockReducedMotion(false);
    await renderWithTheme(
      <EmptyState mascot="salvos" title="Nada salvo ainda" description="Toque no marcador." />,
    );
    await settle();
    expect(screen.getByRole('header', { name: 'Nada salvo ainda' })).toBeTruthy();
    expect(screen.getByTestId('mascot-salvos', { includeHiddenElements: true })).toBeTruthy();
  });
});
