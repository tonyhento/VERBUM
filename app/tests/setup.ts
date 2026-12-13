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

jest.mock('expo-system-ui', () => ({
  setBackgroundColorAsync: jest.fn(async () => undefined),
}));

/** Lembretes locais (D-067): agendamento simulado e permissão controlável no teste. */
jest.mock('expo-notifications', () => {
  const scheduled = new Map<string, unknown>();
  const permission = { granted: true, canAskAgain: true };
  return {
    __scheduled: scheduled,
    __permission: permission,
    setNotificationHandler: jest.fn(),
    setNotificationChannelAsync: jest.fn(async () => null),
    getPermissionsAsync: jest.fn(async () => ({ ...permission })),
    getExactAlarmPermissionsAsync: jest.fn(async () => ({ granted: true })),
    requestExactAlarmPermissionsAsync: jest.fn(async () => ({ granted: true })),
    requestPermissionsAsync: jest.fn(async () => ({ ...permission })),
    scheduleNotificationAsync: jest.fn(async (request: { identifier: string }) => {
      scheduled.set(request.identifier, request);
      return request.identifier;
    }),
    cancelScheduledNotificationAsync: jest.fn(async (id: string) => {
      scheduled.delete(id);
    }),
    AndroidImportance: { DEFAULT: 3 },
    SchedulableTriggerInputTypes: { DAILY: 'daily', TIME_INTERVAL: 'timeInterval' },
  };
});
