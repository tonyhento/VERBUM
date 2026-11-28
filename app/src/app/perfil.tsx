import { useRouter } from 'expo-router';
import { Settings, UserRound } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText, Avatar, Card, ListGroup, ListItem, Screen, SectionHeader } from '@/components';
import { BIBLE_DB_BUILD_ID } from '@/database/bibleDatabase';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useTheme } from '@/theme';

/** Perfil contextual (aberto pelo avatar). Estrutura inicial da Etapa 1. */
export default function ProfileScreen() {
  const router = useRouter();
  const displayName = usePreferencesStore((state) => state.displayName);
  const { spacing } = useTheme();
  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={{ gap: spacing.xl }}>
        <Card>
          <View style={[styles.identity, { gap: spacing.md + 2 }]}>
            <Avatar name={displayName} size={52} />
            <View style={styles.identityText}>
              <AppText variant="title">{displayName || 'Visitante'}</AppText>
              <AppText color="textSecondary">Usando sem conta</AppText>
            </View>
          </View>
        </Card>
        <View>
          <SectionHeader title="Conta e preferências" />
          <ListGroup>
            <ListItem
              icon={UserRound}
              title="Entrar ou criar conta"
              subtitle="Opcional"
              onPress={() => router.push('/entrar')}
            />
            <ListItem
              icon={Settings}
              title="Configurações"
              onPress={() => router.push('/configuracoes')}
            />
          </ListGroup>
        </View>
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
