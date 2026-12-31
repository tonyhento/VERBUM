/**
 * Lembretes na versão web: não existem. O navegador não agenda avisos com o site fechado,
 * então a tela de Notificações explica isso em vez de oferecer um botão que não funciona.
 */
export function configureReminderHandler(): void {}

export async function reapplyReminders(_reminders?: unknown): Promise<void> {}
