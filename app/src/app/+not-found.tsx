import { Link, Stack } from 'expo-router';
import { View } from 'react-native';

import { AppText, Screen } from '@/components';
import { useTheme } from '@/theme';

export default function NotFoundScreen() {
  const { spacing } = useTheme();
  return (
    <>
      <Stack.Screen options={{ title: 'Página não encontrada' }} />
      <Screen withHeader={false} withTabBar={false}>
        <View style={{ gap: spacing.md }}>
          <AppText variant="title">Não encontramos esta página.</AppText>
          <Link href="/">
            <AppText variant="button" color="brand">
              Voltar ao início
            </AppText>
          </Link>
        </View>
      </Screen>
    </>
  );
}
