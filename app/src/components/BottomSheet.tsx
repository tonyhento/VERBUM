import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  /**
   * `true` (padrão): sobre um fundo escurecido, bloqueando a tela.
   * `false`: ancorado na base, sem fundo — a tela atrás continua tocável
   * (usado nas ações do versículo e na aparência da leitura).
   */
  modal?: boolean;
  /** Altura máxima em fração da tela (padrão 0,85). */
  maxHeight?: number;
  testID?: string;
}

const DISMISS_DISTANCE = 80;
const DISMISS_VELOCITY = 0.8;

/**
 * Folha inferior própria (D-029): Modal + Animated + PanResponder do React
 * Native. Anima a entrada e a saída, fecha ao arrastar para baixo, ao tocar
 * no fundo ou com o botão voltar do Android, evita o teclado e respeita
 * "Reduzir movimento".
 */
export function BottomSheet({
  visible,
  onClose,
  children,
  title,
  modal = true,
  maxHeight = 0.85,
  testID,
}: BottomSheetProps) {
  const { colors, radii, spacing, motion, layout } = useTheme();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const [height, setHeight] = useState(420);
  const [progress] = useState(() => new Animated.Value(0));
  const [drag] = useState(() => new Animated.Value(0));
  const [reduceMotion, setReduceMotion] = useState(false);

  // Monta antes de animar a entrada (ajuste de estado durante a renderização).
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const [x1, y1, x2, y2] = motion.easing.standard;
    if (visible) {
      drag.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: reduceMotion ? 0 : motion.base,
        easing: Easing.bezier(x1, y1, x2, y2),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(progress, {
        toValue: 0,
        duration: reduceMotion ? 0 : motion.fast,
        easing: Easing.bezier(x1, y1, x2, y2),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [visible, progress, drag, motion, reduceMotion]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (g.dy > DISMISS_DISTANCE || g.vy > DISMISS_VELOCITY) {
            onClose();
          } else {
            Animated.spring(drag, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
          }
        },
        onPanResponderTerminate: () =>
          Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start(),
      }),
    [drag, onClose],
  );

  if (!mounted) return null;

  const translateY = Animated.add(
    progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }),
    drag,
  );

  const sheet = (
    <Animated.View
      testID={testID}
      accessibilityViewIsModal={modal}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      style={[
        styles.sheet,
        modal ? null : styles.shadow,
        {
          backgroundColor: colors.surface,
          borderTopLeftRadius: radii.sheet,
          borderTopRightRadius: radii.sheet,
          paddingBottom: Math.max(insets.bottom, spacing.lg),
          maxHeight: `${maxHeight * 100}%`,
          shadowColor: colors.shadow,
          transform: [{ translateY }],
        },
      ]}
    >
      <View
        {...pan.panHandlers}
        style={{ paddingTop: spacing.sm, paddingBottom: title ? spacing.xs : spacing.sm }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar"
          accessibilityHint="Arraste para baixo ou toque para fechar"
          onPress={onClose}
          hitSlop={12}
          style={[styles.handleArea, { minHeight: layout.touchTarget / 2 }]}
        >
          <View style={[styles.handle, { backgroundColor: colors.separator }]} />
        </Pressable>
        {title ? (
          <AppText
            variant="title"
            accessibilityRole="header"
            style={{ paddingHorizontal: layout.screenPadding, marginTop: spacing.xs }}
          >
            {title}
          </AppText>
        ) : null}
      </View>
      <View style={styles.body}>{children}</View>
    </Animated.View>
  );

  if (!modal) {
    return (
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        <View pointerEvents="box-none" style={styles.anchor}>
          {sheet}
        </View>
      </View>
    );
  }

  return (
    <Modal transparent visible onRequestClose={onClose} statusBarTranslucent animationType="none">
      <KeyboardAvoidingView
        style={styles.anchor}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.backdrop, opacity: progress }]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar"
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        {sheet}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  anchor: { flex: 1, justifyContent: 'flex-end' },
  sheet: { width: '100%', alignSelf: 'center', maxWidth: 720 },
  shadow: {
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 12,
  },
  handleArea: { alignItems: 'center', justifyContent: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3 },
  body: { flexShrink: 1 },
});
