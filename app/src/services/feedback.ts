import * as Haptics from 'expo-haptics';

/**
 * Resposta tátil discreta (D-037). Falhas são ignoradas: a háptica nunca
 * pode interromper uma ação do usuário.
 */
export const feedback = {
  selection: () => Haptics.selectionAsync().catch(() => undefined),
  light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined),
  success: () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined),
  warning: () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined),
};
