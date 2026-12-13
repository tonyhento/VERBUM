import { useRouter } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, Divider, Screen } from '@/components';
import { LUMI_ART } from '@/components/lumiArt';
import { readerHref } from '@/features/bible/navigation';
import { LUMI_PASSAGE } from '@/features/lumi/navigation';
import { useTheme } from '@/theme';

/**
 * Conheça a Lumi (D-065): apresentação opcional da mascote, aberta pelo Perfil.
 * Não faz parte do onboarding nem tem aba própria. A ilustração é decorativa:
 * o texto logo abaixo já apresenta a Lumi.
 */
export default function MeetLumiScreen() {
  const router = useRouter();
  const { spacing } = useTheme();
  const { book, chapter, verse } = LUMI_PASSAGE;

  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={{ gap: spacing.xxl }}>
        <View style={[styles.center, { gap: spacing.xl }]}>
          <Image
            source={LUMI_ART.diario}
            accessible={false}
            accessibilityIgnoresInvertColors
            style={styles.art}
          />
          <AppText variant="passage" style={styles.centerText}>
            Esta é a Lumi, a ovelhinha do VERBUM. Ela representa cada um de nós na caminhada com
            Cristo.
          </AppText>
        </View>

        <Divider />

        <View style={{ gap: spacing.sm }}>
          <AppText variant="editorialSubtitle" color="brand" accessibilityRole="header">
            O Bom Pastor e a luz da Palavra
          </AppText>
          <AppText color="textSecondary">
            Cristo é o Bom Pastor, que conhece e cuida de suas ovelhas. A Lumi nos lembra desse
            cuidado e da luz que encontramos na Palavra de Deus para dar o próximo passo.
          </AppText>
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="editorialSubtitle" color="brand" accessibilityRole="header">
            Onde você encontra a Lumi
          </AppText>
          <AppText color="textSecondary">
            A Lumi aparece no Diário, nos Favoritos, nas Anotações e nos Grifos enquanto esses
            espaços aguardam seu primeiro registro.
          </AppText>
        </View>

        <Card tone="verse" style={{ gap: spacing.md }}>
          <AppText variant="passage" color="brand" style={styles.centerText}>
            Salmos 119:105
          </AppText>
          <Button
            label="Ler Salmos 119:105"
            fullWidth
            onPress={() => router.push(readerHref(book, chapter, verse))}
          />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  /** Ilustração em destaque, maior que a dos estados vazios. */
  art: { width: 184, height: 184 },
});
