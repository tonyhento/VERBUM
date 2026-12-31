import { Tabs } from 'expo-router/tabs';
import { BookOpen, House, UserRound } from 'lucide-react-native';

import { TabBar, type TabDefinition } from '@/components';
import { useDesktop } from '@/hooks/useDesktop';

/**
 * Navegação principal (D-058, substitui a D-006): Início, Bíblia e Perfil.
 * Diário, Caminhada e Explorar são telas próprias, abertas pelo Perfil.
 */
const TABS: Record<string, TabDefinition> = {
  index: { label: 'Início', icon: House },
  biblia: { label: 'Bíblia', icon: BookOpen },
  perfil: { label: 'Perfil', icon: UserRound },
};

export default function TabsLayout() {
  // No computador, o menu lateral (SideNav) faz o papel das abas.
  const desktop = useDesktop();
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (desktop ? null : <TabBar {...props} tabs={TABS} />)}
    >
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="biblia" options={{ title: 'Bíblia' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
