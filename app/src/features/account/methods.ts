/**
 * Formas de entrar disponíveis nesta versão (D-005 atualizada, D-053: só Android, sem Apple).
 *
 *   - google (Etapa 6.3, D-062): ligado automaticamente quando o build tem o Supabase, o
 *     Client ID Web do Google (`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`) e o módulo nativo
 *     (development build ou APK). A disponibilidade real fica em `useAuthStore().google`;
 *     no Expo Go ou sem configuração, a tela mostra o botão desativado, sem simular login.
 *   - email (Etapa 6.4): código de 6 dígitos + SMTP próprio. Desligado até lá.
 */
export const SIGN_IN_METHODS = {
  email: false,
} as const;

export type SignInMethod = 'google' | keyof typeof SIGN_IN_METHODS;
