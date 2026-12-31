import Constants from 'expo-constants';
import { BookOpen, Database, Info, Shapes, ShieldCheck, Type } from 'lucide-react-native';
import { Linking, View } from 'react-native';

import { AppText, ListItem, Screen } from '@/components';
import { BIBLE_DB_BUILD_ID } from '@/database/bibleDatabase';
import { SettingsGroup } from '@/features/settings/SettingsGroup';
import { useTheme } from '@/theme';

const PRIVACY_URL = 'https://hentony.duckdns.org:3400/privacidade.html';

/** Sobre o VERBUM (D-067): versão, política de privacidade (PER-08) e créditos. */
export default function AboutScreen() {
  const { spacing } = useTheme();
  const version = Constants.expoConfig?.version ?? '0.1.0';
  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={{ gap: spacing.xl }}>
        <AppText color="textSecondary">
          O VERBUM foi criado para aproximar as pessoas da Palavra de Deus e ajudá-las a cultivar
          uma rotina de leitura, reflexão e oração. Gratuito e sem anúncios.
        </AppText>
        <SettingsGroup title="Aplicativo">
          <ListItem icon={Info} title="Versão" value={version} />
          <ListItem
            icon={ShieldCheck}
            title="Política de privacidade"
            onPress={() => void Linking.openURL(PRIVACY_URL)}
          />
        </SettingsGroup>
        <SettingsGroup title="Fontes e créditos">
          <ListItem
            icon={BookOpen}
            title="Texto bíblico"
            subtitle="Bíblia Livre (BLIVRE), fev. 2018 · Diego Santos, Mario Sérgio e Marco Teles · CC BY 3.0 BR · ebible.org/porbr2018 · Com correções de ortografia e gramática do VERBUM"
          />
          <ListItem icon={Database} title="Banco da Bíblia" value={BIBLE_DB_BUILD_ID} />
          <ListItem
            icon={Type}
            title="Fonte"
            subtitle="Source Serif 4 · SIL Open Font License 1.1"
          />
          <ListItem icon={Shapes} title="Ícones" subtitle="Lucide · licença ISC" />
        </SettingsGroup>
      </View>
    </Screen>
  );
}
