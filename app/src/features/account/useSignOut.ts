import { useCallback } from 'react';
import { Alert } from 'react-native';

import { useAuthStore, type AuthProvider } from '@/state/authStore';
import { useToastStore } from '@/state/toastStore';

/** Nome amigável da forma de entrar. */
export const PROVIDER_LABEL: Record<AuthProvider, string> = {
  google: 'Conta Google',
  email: 'Conta com e-mail',
  other: 'Conta VERBUM',
};

/**
 * Confirma e sai da conta neste aparelho (mesmo texto no Perfil e em
 * Configurações). Os registros da conta ficam guardados no aparelho.
 */
export function useSignOutConfirm(): () => void {
  const signOut = useAuthStore((s) => s.signOut);
  const showToast = useToastStore((s) => s.show);
  return useCallback(() => {
    if (!signOut) return;
    Alert.alert(
      'Sair da conta neste aparelho?',
      'Os registros desta conta continuam guardados aqui e voltam quando você entrar de novo. Enquanto isso, o VERBUM volta ao modo visitante.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            showToast('Você saiu da conta neste aparelho');
          },
        },
      ],
    );
  }, [signOut, showToast]);
}
