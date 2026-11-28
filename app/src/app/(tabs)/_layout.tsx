import { Tabs } from 'expo-router/tabs';
import { BookOpen, Compass, Footprints, House, NotebookPen } from 'lucide-react-native';

import { TabBar, type TabDefinition } from '@/components';

/** Navegação principal aprovada (D-006): Início, Bíblia, Explorar, Diário, Caminhada. */
const TABS: Record<string, TabDefinition> = {
  index: { label: 'Início', icon: House },
  biblia: { label: 'Bíblia', icon: BookOpen },
  explorar: { label: 'Explorar', icon: Compass },
  diario: { label: 'Diário', icon: NotebookPen },
  caminhada: { label: 'Caminhada', icon: Footprints },
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar {...props} tabs={TABS} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="biblia" options={{ title: 'Bíblia' }} />
      <Tabs.Screen name="explorar" options={{ title: 'Explorar' }} />
      <Tabs.Screen name="diario" options={{ title: 'Diário' }} />
      <Tabs.Screen name="caminhada" options={{ title: 'Caminhada' }} />
    </Tabs>
  );
}
