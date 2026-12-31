import { View } from 'react-native';

import { AppText, Screen } from '@/components';
import { useTheme } from '@/theme';

/** Notificações na versão web: os lembretes ainda não existem (D-075). */
export default function NotificationsWebScreen() {
  const { spacing } = useTheme();
  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={{ gap: spacing.md }}>
        <AppText variant="title" accessibilityRole="header">
          Lembretes
        </AppText>
        <AppText color="textSecondary">
          Os lembretes diários ainda não estão disponíveis nesta versão.
        </AppText>
      </View>
    </Screen>
  );
}
