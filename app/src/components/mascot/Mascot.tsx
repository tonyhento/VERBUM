import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { MASCOT_LAYERS } from './layers';
import { MASCOT_POSES, TAP_HOP, type MascotMotion, type MascotPose } from './poses';

export interface MascotProps {
  pose: MascotPose;
  /** Lado do quadro, em pontos. */
  size?: number;
  /** Desliga o pulinho ao toque (a animação contínua continua). */
  interactive?: boolean;
}

const EASING = {
  inOut: Easing.inOut(Easing.ease),
  linear: Easing.linear,
  out: Easing.out(Easing.ease),
} as const;

/**
 * Preferência "Reduzir movimento" do sistema. Começa `null` (desconhecida) para
 * nenhuma animação disparar antes da resposta.
 */
function useReducedMotion(): boolean | null {
  const [reduced, setReduced] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => alive && setReduced(value))
      .catch(() => alive && setReduced(false));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) =>
      setReduced(value),
    );
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduced;
}

function originOf(origin: readonly [number, number] | undefined) {
  const [x, y] = origin ?? [0.5, 0.5];
  return `${x * 100}% ${y * 100}%`;
}

function loopFor(value: Animated.Value, motion: MascotMotion) {
  const easing = EASING[motion.easing ?? 'inOut'];
  if (motion.mode === 'pingpong') {
    return Animated.loop(
      Animated.sequence([
        Animated.timing(value, {
          toValue: 1,
          duration: motion.duration,
          easing,
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0,
          duration: motion.duration,
          easing,
          useNativeDriver: true,
        }),
      ]),
    );
  }
  return Animated.loop(
    Animated.timing(value, {
      toValue: 1,
      duration: motion.duration,
      easing,
      useNativeDriver: true,
    }),
  );
}

function animatedStyle(value: Animated.Value, motion: MascotMotion, size: number) {
  const inputRange = motion.mode === 'pingpong' ? [0, 1] : [...(motion.frames ?? [0, 1])];
  const track = (output: readonly number[] | undefined, scale = 1) => {
    if (!output) return undefined;
    const values = output.map((v) => v * scale);
    return value.interpolate({
      inputRange,
      outputRange: motion.inverse ? [...values].reverse() : values,
    });
  };
  const rotate = motion.rotate
    ? value.interpolate({
        inputRange,
        outputRange: (motion.inverse ? [...motion.rotate].reverse() : motion.rotate).map(
          (d) => `${d}deg`,
        ),
      })
    : undefined;

  return {
    transformOrigin: originOf(motion.origin),
    transform: [
      { translateX: track(motion.translateX, size) ?? 0 },
      { translateY: track(motion.translateY, size) ?? 0 },
      { rotate: rotate ?? '0deg' },
      { scaleX: track(motion.scaleX) ?? 1 },
      { scaleY: track(motion.scaleY) ?? 1 },
    ],
    opacity: track(motion.opacity) ?? 1,
  };
}

/**
 * A ovelha do VERBUM em uma das poses (D-060). Decorativa: fica escondida dos
 * leitores de tela, porque o título do estado vazio já diz o que importa.
 * Respeita "Reduzir movimento": com ele ligado, a ovelha fica parada e não pula.
 */
export function Mascot({ pose, size = 148, interactive = true }: MascotProps) {
  const layers = MASCOT_POSES[pose];
  const reducedMotion = useReducedMotion();
  const animate = reducedMotion === false;

  const values = useMemo(() => layers.map(() => new Animated.Value(0)), [layers]);
  const [hop] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!animate) return;
    const loops = layers.flatMap((layer, i) => {
      const value = values[i];
      return layer.motion && value ? [loopFor(value, layer.motion)] : [];
    });
    loops.forEach((l) => l.start());
    return () => {
      loops.forEach((l) => l.stop());
      values.forEach((v) => v.setValue(0));
    };
  }, [animate, layers, values]);

  const onPress = () => {
    if (!animate) return;
    hop.setValue(0);
    Animated.timing(hop, {
      toValue: 1,
      duration: TAP_HOP.duration,
      easing: Easing.bezier(0.3, 0.7, 0.4, 1),
      useNativeDriver: true,
    }).start();
  };

  const hopRange = { inputRange: [...TAP_HOP.frames] };
  const hopStyle = {
    transformOrigin: originOf(TAP_HOP.origin),
    transform: [
      {
        translateY: hop.interpolate({
          ...hopRange,
          outputRange: TAP_HOP.translateY.map((v) => v * size),
        }),
      },
      { scaleX: hop.interpolate({ ...hopRange, outputRange: [...TAP_HOP.scaleX] }) },
      { scaleY: hop.interpolate({ ...hopRange, outputRange: [...TAP_HOP.scaleY] }) },
    ],
  };

  return (
    <Pressable
      testID={`mascot-${pose}`}
      onPress={interactive ? onPress : undefined}
      disabled={!interactive}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ width: size, height: size }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, hopStyle]}>
        {layers.map((layer, i) => {
          const value = values[i];
          const style =
            animate && layer.motion && value ? animatedStyle(value, layer.motion, size) : null;
          const content = <SvgXml xml={MASCOT_LAYERS[layer.name]} width={size} height={size} />;
          return style ? (
            <Animated.View
              key={layer.name}
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, style]}
            >
              {content}
            </Animated.View>
          ) : (
            <View key={layer.name} pointerEvents="none" style={StyleSheet.absoluteFill}>
              {content}
            </View>
          );
        })}
      </Animated.View>
    </Pressable>
  );
}
