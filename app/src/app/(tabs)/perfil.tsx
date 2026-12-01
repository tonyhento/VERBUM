import { useRouter, type Href } from 'expo-router';
import {
  ChevronRight,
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
  type LucideIcon,
} from 'lucide-react-native';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  Card,
  ListGroup,
  ListItem,
  Screen,
  ScreenIntro,
  SectionHeader,
} from '@/components';
import { BIBLE_DB_BUILD_ID } from '@/database/bibleDatabase';
import { bibleRoutes } from '@/features/bible/navigation';
import { exploreRoutes } from '@/features/explore/navigation';
import { journalRoutes } from '@/features/journal/navigation';
import { progressRoutes } from '@/features/progress/navigation';
import { useAuthStore, type AuthProvider } from '@/state/authStore';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useToastStore } from '@/state/toastStore';
import { useTheme } from '@/theme';

const PROVIDER_LABEL: Record<AuthProvider, string> = {
  google: 'Conta Google',
  email: 'Conta com e-mail',
  other: 'Conta VERBUM',
};

/** Atalho grande para uma área pessoal (Diário, Caminhada, Explorar). */
function SpaceLink({
  icon: Icon,
  title,
  description,
  tint,
  ink,
  href,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  tint: string;
  ink: string;
  href: Href;
}) {
  const router = useRouter();
  const { colors, spacing, radii, layout, icons, opacity } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${description}`}
      onPress={() => router.push(href)}
      style={({ pressed }) => [
        styles.space,
        {
          gap: spacing.md + 2,
          padding: spacing.lg,
          borderRadius: radii.card,
          backgroundColor: colors.surface,
          opacity: pressed ? opacity.pressed : 1,
        },
      ]}
    >
      <View
        style={[
          styles.spaceIcon,
          {
            width: layout.spaceTileSize,
            height: layout.spaceTileSize,
            backgroundColor: tint,
            borderRadius: radii.control,
          },
        ]}
      >
        <Icon size={icons.size} color={ink} strokeWidth={icons.strokeWidth} />
      </View>
      <View style={styles.flex}>
        <AppText variant="editorialSubtitle">{title}</AppText>
        <AppText color="textSecondary">{description}</AppText>
      </View>
      <ChevronRight size={icons.sizeSmall} color={colors.textSecondary} />
    </Pressable>
  );
}

/**
 * Aba Perfil (D-058): o espaço pessoal. Reúne a conta, os atalhos para Diário,
 * Caminhada e Explorar, os guardados da Bíblia e as configurações.
 */
export default function ProfileTab() {
  const router = useRouter();
  const displayName = usePreferencesStore((state) => state.displayName);
  const status = useAuthStore((s) => s.status);
  const account = useAuthStore((s) => s.account);
  const signOut = useAuthStore((s) => s.signOut);
  const showToast = useToastStore((s) => s.show);
  const { colors, highlights, spacing } = useTheme();

  const isAccount = status === 'signedIn' || status === 'expired';
  const subtitle =
    status === 'signedIn'
      ? (account?.email ?? (account ? PROVIDER_LABEL[account.provider] : 'Conta conectada'))
      : status === 'expired'
        ? 'Sessão encerrada'
        : 'Usando sem conta';

  const confirmSignOut = () => {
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
  };

  return (
    <Screen>
      <ScreenIntro title="Perfil" description="Seu espaço pessoal no VERBUM." />
      <View style={{ gap: spacing.xl }}>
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

        <View style={{ gap: spacing.sm + 2 }}>
          <SpaceLink
            icon={NotebookPen}
            title="Diário"
            description="Reflexões, orações e versículos"
            tint={highlights.lavender}
            ink={colors.brandDeep}
            href={journalRoutes.list}
          />
          <SpaceLink
            icon={Footprints}
            title="Caminhada"
            description="Sua semana, calendário e leitura da Bíblia"
            tint={colors.brandTint}
            ink={colors.tileIcon}
            href={progressRoutes.walk}
          />
          <SpaceLink
            icon={Compass}
            title="Explorar"
            description="Jornadas, estudos, planos e devocionais"
            tint={colors.warmTint}
            ink={colors.warmIcon}
            href={exploreRoutes.explore}
          />
        </View>

        <View>
          <SectionHeader title="Guardados" />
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
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, gap: 2 },
  space: { flexDirection: 'row', alignItems: 'center' },
  spaceIcon: { alignItems: 'center', justifyContent: 'center' },
  version: { textAlign: 'center' },
});
