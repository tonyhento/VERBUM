import * as Clipboard from 'expo-clipboard';
import { Share } from 'react-native';

/** Copia texto para a área de transferência. */
export async function copyText(text: string): Promise<void> {
  await Clipboard.setStringAsync(text);
}

/** Abre a folha de compartilhamento nativa do sistema. Retorna false se a pessoa cancelou. */
export async function shareText(message: string): Promise<boolean> {
  const result = await Share.share({ message });
  return result.action === Share.sharedAction;
}
