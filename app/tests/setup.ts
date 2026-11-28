/* Simulações de módulos nativos usados pelo app (ambiente de teste). */

jest.mock('expo-crypto', () => ({
  getRandomBytes: (n: number) => new Uint8Array(jest.requireActual('node:crypto').randomBytes(n)),
}));

jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn(async () => true),
}));

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(async () => undefined),
  impactAsync: jest.fn(async () => undefined),
  notificationAsync: jest.fn(async () => undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

