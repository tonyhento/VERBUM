import type { MascotLayerName } from './layers';

/**
 * Poses da ovelha (D-060). Cada pose empilha camadas SVG do fundo para a frente;
 * as camadas com `motion` se movem em repetição leve.
 *
 * Unidades:
 * - `origin`: ponto de giro/escala em fração do quadro (0–1), como o transform-origin do CSS.
 * - `translateX`/`translateY`: fração do lado do quadro (o tamanho em pontos sai do `size`).
 * - `rotate`: graus.
 */
export type MascotPose =
  'boas-vindas' | 'diario' | 'caminhada' | 'busca' | 'salvos' | 'offline' | 'concluido';

export interface MascotMotion {
  /** Duração de um ciclo, em ms. */
  duration: number;
  /**
   * `pingpong`: vai do primeiro ao último valor e volta (como `alternate` no CSS).
   * `loop`: percorre os quadros-chave e recomeça.
   */
  mode: 'pingpong' | 'loop';
  /** Começa no meio do ciclo (fase oposta), para alternar pares como as patas. */
  inverse?: boolean;
  easing?: 'inOut' | 'linear' | 'out';
  origin?: readonly [number, number];
  /** Quadros-chave de 0 a 1 (só para `loop`; no `pingpong` é sempre [0, 1]). */
  frames?: readonly number[];
  rotate?: readonly number[];
  translateX?: readonly number[];
  translateY?: readonly number[];
  scaleX?: readonly number[];
  scaleY?: readonly number[];
  opacity?: readonly number[];
}

export interface MascotLayer {
  name: MascotLayerName;
  motion?: MascotMotion;
}

/** Os deslocamentos do canvas foram desenhados num quadro de 186 pt. */
const px = (value: number) => value / 186;

const sway = (
  duration: number,
  origin: readonly [number, number],
  from: number,
  to: number,
): MascotMotion => ({
  duration,
  mode: 'pingpong',
  easing: 'inOut',
  origin,
  rotate: [from, to],
});

const breathe: MascotMotion = {
  duration: 3200,
  mode: 'pingpong',
  easing: 'inOut',
  origin: [0.5, 0.9],
  scaleY: [1, 1.03],
};

const step = (origin: readonly [number, number], inverse = false): MascotMotion => ({
  duration: 800,
  mode: 'pingpong',
  easing: 'inOut',
  origin,
  rotate: [-9, 9],
  inverse,
});

const bob: MascotMotion = {
  duration: 400,
  mode: 'pingpong',
  easing: 'inOut',
  translateY: [0, px(-3)],
};

const twinkle = (inverse = false): MascotMotion => ({
  duration: 800,
  mode: 'pingpong',
  easing: 'inOut',
  opacity: [0.2, 1],
  inverse,
});

export const MASCOT_POSES: Record<MascotPose, readonly MascotLayer[]> = {
  'boas-vindas': [
    { name: 'boas-vindas--base' },
    { name: 'boas-vindas--head', motion: sway(3000, [0.467, 0.476], -3, 3) },
    { name: 'boas-vindas--wave', motion: sway(1100, [0.624, 0.595], -14, 10) },
    {
      name: 'boas-vindas--motion',
      motion: { duration: 1100, mode: 'pingpong', easing: 'inOut', opacity: [0.15, 1] },
    },
  ],
  diario: [
    { name: 'diario--base' },
    { name: 'diario--head', motion: sway(2400, [0.5, 0.45], 0, 3) },
    { name: 'diario--front' },
    {
      name: 'diario--pen',
      motion: {
        duration: 900,
        mode: 'loop',
        easing: 'linear',
        frames: [0, 0.25, 0.5, 0.75, 1],
        translateX: [0, px(-5), px(-1), px(-6), 0],
        translateY: [0, px(3), px(-1), px(2), 0],
      },
    },
  ],
  caminhada: [
    { name: 'caminhada--ground' },
    { name: 'caminhada--legbl', motion: step([0.243, 0.714]) },
    { name: 'caminhada--legbr', motion: step([0.524, 0.714], true) },
    { name: 'caminhada--body', motion: bob },
    { name: 'caminhada--legfl', motion: step([0.186, 0.724], true) },
    { name: 'caminhada--legfr', motion: step([0.471, 0.733]) },
    { name: 'caminhada--upper', motion: bob },
  ],
  busca: [
    {
      name: 'busca--lamb',
      motion: {
        duration: 2800,
        mode: 'loop',
        easing: 'inOut',
        origin: [0.52, 0.6],
        frames: [0, 0.4, 0.62, 1],
        translateY: [0, px(9), px(-4), 0],
        rotate: [0, 0, 2, 0],
      },
    },
    { name: 'busca--front' },
  ],
  salvos: [
    { name: 'salvos--lamb', motion: breathe },
    {
      name: 'salvos--zzz',
      motion: {
        duration: 3200,
        mode: 'loop',
        easing: 'out',
        frames: [0, 0.3, 1],
        opacity: [0, 1, 0],
        translateX: [0, px(-2), px(-6)],
        translateY: [px(6), px(-1), px(-14)],
      },
    },
  ],
  offline: [
    {
      name: 'offline--cloud',
      motion: { duration: 4000, mode: 'pingpong', easing: 'inOut', translateX: [px(-5), px(5)] },
    },
    {
      name: 'offline--drops',
      motion: {
        duration: 1000,
        mode: 'loop',
        easing: 'linear',
        frames: [0, 0.3, 1],
        opacity: [0, 1, 0],
        translateY: [px(-4), px(0.8), px(10)],
      },
    },
    { name: 'offline--base' },
    { name: 'offline--head', motion: sway(3600, [0.469, 0.557], -3, 3) },
  ],
  concluido: [
    {
      name: 'concluido--shadow',
      motion: {
        duration: 1200,
        mode: 'loop',
        easing: 'inOut',
        origin: [0.495, 0.952],
        frames: [0, 0.45, 1],
        scaleX: [1, 0.7, 1],
        scaleY: [1, 0.7, 1],
        opacity: [1, 0.5, 1],
      },
    },
    {
      name: 'concluido--lamb',
      motion: {
        duration: 1200,
        mode: 'loop',
        easing: 'inOut',
        origin: [0.5, 0.92],
        frames: [0, 0.15, 0.45, 0.7, 1],
        translateY: [0, 0, px(-16), 0, 0],
        scaleX: [1, 1.04, 0.98, 1.03, 1],
        scaleY: [1, 0.96, 1.03, 0.97, 1],
      },
    },
    { name: 'concluido--spa', motion: twinkle() },
    { name: 'concluido--spb', motion: twinkle(true) },
  ],
};

/** Pulinho ao toque, igual para todas as poses. */
export const TAP_HOP = {
  duration: 700,
  origin: [0.5, 0.9] as const,
  frames: [0, 0.3, 0.6, 1],
  translateY: [0, px(-16), 0, 0],
  scaleX: [1, 1.05, 0.97, 1],
  scaleY: [1, 0.97, 1.03, 1],
} as const;
