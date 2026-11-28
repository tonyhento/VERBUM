import { StyleSheet, View } from 'react-native';

import { AppText, Avatar, Card, Screen, UpcomingCard } from '@/components';
import { BIBLE_DB_BUILD_ID } from '@/database/bibleDatabase';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useTheme } from '@/theme';

export default function ProfileScreen() {
  const displayName = usePreferencesStore((state) => state.displayName);
  const { spacing } = useTheme();
  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={{ gap: spacing.md }}>
        <Card>
          <View style={[styles.identity, { gap: spacing.md + 2 }]}>
            <Avatar name={displayName} size={52} />
            <View style={styles.identityText}>
              <AppText variant="title">{displayName || 'Visitante'}</AppText>
              <AppText color="textSecondary">Usando sem conta</AppText>
            </View>
          </View>
        </Card>
        <UpcomingCard
          stage="Etapa 6"
          title="Conta e preferências"
          description="Nome, aparência, leitura, notificações, sincronização, privacidade e créditos."
        />
        <AppText variant="footnote" color="textSecondary" style={styles.version}>
          {`VERBUM 0.1.0 · Bíblia ${BIBLE_DB_BUILD_ID}`}
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center' },
  identityText: { flex: 1, gap: 2 },
  version: { textAlign: 'center' },
});
