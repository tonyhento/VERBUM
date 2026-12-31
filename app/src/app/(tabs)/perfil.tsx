import { useRouter } from 'expo-router';
import {
  Compass,
  Footprints,
  Heart,
  Highlighter,
  LogIn,
  LogOut,
  NotebookPen,
  Settings,
  StickyNote,
  UserRound,
} from 'lucide-react-native';
import { Image, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  Card,
  Columns,
  ListGroup,
  ListItem,
  Screen,
  ScreenIntro,
  SectionHeader,
} from '@/components';
import { TopBar } from '@/components/TopBar';
import { LUMI_ART } from '@/components/lumiArt';
import { BIBLE_DB_BUILD_ID } from '@/database/bibleDatabase';
import { bibleRoutes } from '@/features/bible/navigation';
import { PROVIDER_LABEL, useSignOutConfirm } from '@/features/account/useSignOut';
import { exploreRoutes } from '@/features/explore/navigation';
import { journalRoutes } from '@/features/journal/navigation';
import { lumiRoute } from '@/features/lumi/navigation';
import { progressRoutes } from '@/features/progress/navigation';
import { useDesktop } from '@/hooks/useDesktop';
import { useAuthStore } from '@/state/authStore';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useTheme } from '@/theme';

/**
 * Aba Perfil (D-058, D-065): o espaço pessoal. Reúne a conta, os atalhos para
 * Diário, Caminhada e Explorar, as marcações da Bíblia, Conheça a Lumi e as
 * configurações. Cabeçalho com voltar e título, como as telas internas.
 */
export default function ProfileTab() {
  const router = useRouter();
  const desktop = useDesktop();
  const displayName = usePreferencesStore((state) => state.displayName);
  const status = useAuthStore((s) => s.status);
  const account = useAuthStore((s) => s.account);
  const { colors, layout, radii, spacing } = useTheme();

  const isAccount = status === 'signedIn' || status === 'expired';
  const subtitle =
    status === 'signedIn'
      ? (account?.email ?? (account ? PROVIDER_LABEL[account.provider] : 'Conta conectada'))
      : status === 'expired'
        ? 'Sessão encerrada'
        : 'Usando sem conta';

  const confirmSignOut = useSignOutConfirm();

  const goBack = () => (router.canGoBack() ? router.back() : router.navigate('/'));

  return (
    <Screen wide topBar={<TopBar title="Perfil" onBack={goBack} />}>
      {desktop ? <ScreenIntro title="Perfil" /> : null}
      <Columns
        gap={spacing.xl}
        side={
          <>
            <View>
              <SectionHeader title="Sobre" />
              <ListGroup>
                <ListItem
                  title="Conheça a Lumi"
                  subtitle="A história da ovelhinha do VERBUM"
                  leading={
                    <View
                      style={{
                        width: layout.tileSize,
                        height: layout.tileSize,
                        borderRadius: radii.tile,
                        backgroundColor: colors.brandTint,
                        overflow: 'hidden',
                      }}
                    >
                      <Image
                        source={LUMI_ART.diario}
                        accessible={false}
                        accessibilityIgnoresInvertColors
                        style={styles.lumiThumb}
                      />
                    </View>
                  }
                  onPress={() => router.push(lumiRoute)}
                />
              </ListGroup>
            </View>

            <View>
              <SectionHeader title="Conta e preferências" />
              <ListGroup>
                {status === 'signedIn' ? (
                  <ListItem icon={LogOut} title="Sair da conta" onPress={confirmSignOut} />
                ) : status === 'expired' ? (
                  <>
                    <ListItem
                      icon={LogIn}
                      title="Entrar novamente"
                      onPress={() => router.push('/entrar')}
                    />
                    <ListItem
                      icon={UserRound}
                      title="Usar como visitante"
                      subtitle="Os registros da conta ficam guardados neste aparelho"
                      onPress={confirmSignOut}
                    />
                  </>
                ) : (
                  <ListItem
                    icon={UserRound}
                    title="Entrar ou criar conta"
                    subtitle="Opcional"
                    onPress={() => router.push('/entrar')}
                  />
                )}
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
          </>
        }
      >
        <Card>
          <View style={[styles.identity, { gap: spacing.md + 2 }]}>
            <Avatar
              name={displayName || (status === 'signedIn' ? (account?.name ?? '') : '')}
              size={52}
            />
            <View style={styles.flex}>
              <AppText variant="title">
                {displayName ||
                  (status === 'signedIn' ? account?.name : null) ||
                  (isAccount ? 'Sua conta' : 'Visitante')}
              </AppText>
              <AppText color="textSecondary">{subtitle}</AppText>
              {status === 'signedIn' && account?.email ? (
                <AppText variant="footnote" color="textSecondary">
                  {PROVIDER_LABEL[account.provider]}
                </AppText>
              ) : null}
            </View>
            {status === 'guest' ? (
              <Button label="Entrar" variant="soft" onPress={() => router.push('/entrar')} />
            ) : null}
          </View>
          {status === 'expired' ? (
            <AppText
              color="textSecondary"
              style={{ marginTop: spacing.md }}
              accessibilityLiveRegion="polite"
            >
              Sua sessão terminou. Seus registros continuam neste aparelho; entre de novo para
              voltar a usar sua conta.
            </AppText>
          ) : null}
        </Card>

        {/* No computador, estes três já estão no menu lateral. */}
        {desktop ? null : (
          <ListGroup>
            <ListItem
              icon={NotebookPen}
              title="Diário"
              subtitle="Reflexões, orações e versículos"
              onPress={() => router.push(journalRoutes.list)}
            />
            <ListItem
              icon={Footprints}
              title="Caminhada"
              subtitle="Sua semana, calendário e leitura da Bíblia"
              onPress={() => router.push(progressRoutes.walk)}
            />
            <ListItem
              icon={Compass}
              title="Explorar"
              subtitle="Jornadas, estudos, planos e devocionais"
              onPress={() => router.push(exploreRoutes.explore)}
            />
          </ListGroup>
        )}

        <View>
          <SectionHeader title="Suas marcações" />
          <ListGroup>
            <ListItem
              icon={Heart}
              title="Favoritos"
              onPress={() => router.push(bibleRoutes.favorites)}
            />
            <ListItem
              icon={Highlighter}
              title="Grifos"
              onPress={() => router.push(bibleRoutes.highlights)}
            />
            <ListItem
              icon={StickyNote}
              title="Anotações"
              onPress={() => router.push(bibleRoutes.notes)}
            />
          </ListGroup>
        </View>
      </Columns>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, gap: 2 },
  lumiThumb: { width: '100%', height: '100%' },
  version: { textAlign: 'center' },
});
