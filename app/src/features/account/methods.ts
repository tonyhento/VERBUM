/**
 * Formas de entrar disponíveis nesta versão (D-005 atualizada, D-053: só Android, sem Apple).
 *
 * Cada forma só é ligada quando estiver configurada e testada de verdade:
 *   - google: Etapa 6.3 (development build + Google Cloud + provider no Supabase);
 *   - email: Etapa 6.4 (código de 6 dígitos + SMTP próprio).
 * Enquanto `false`, a tela mostra a opção como "em breve", sem simular o login.
 */
export const SIGN_IN_METHODS = {
  google: false,
  email: false,
} as const;

export type SignInMethod = keyof typeof SIGN_IN_METHODS;
