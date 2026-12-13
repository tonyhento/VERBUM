import { Check, Moon, Sun, SunMoon, type LucideIcon } from 'lucide-react-native';
import { useColorScheme, View } from 'react-native';

import { ListItem, Screen } from '@/components';
import { SettingsGroup } from '@/features/settings/SettingsGroup';
import { THEME_LABEL } from '@/features/settings/labels';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useTheme, type ThemePreference } from '@/theme';

const OPTIONS: readonly { value: ThemePreference; icon: LucideIcon; subtitle: string }[] = [
  { value: 'light', icon: Sun, subtitle: 'Fundo claro, o padrão do VERBUM' },
  { value: 'dark', icon: Moon, subtitle: 'Fundo grafite, mais confortável à noite' },
  { value: 'system', icon: SunMoon, subtitle: 'Acompanha a aparência do aparelho' },
];

/** Aparência (D-010, D-067): vale na hora, em todas as telas, e fica salva no aparelho. */
export default function AppearanceScreen() {
  const { colors, icons, spacing } = useTheme();
  const preference = usePreferencesStore((s) => s.themePreference);
  const setThemePreference = usePreferencesStore((s) => s.setThemePreference);
  const system = useColorScheme();

  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={{ gap: spacing.xl }}>
        <SettingsGroup
          title="Tema"
          footer={
            preference === 'system'
              ? `Agora o aparelho está no tema ${system === 'dark' ? 'escuro' : 'claro'}.`
              : 'O tema escolhido vale mesmo que o aparelho mude de aparência.'
          }
        >
          {OPTIONS.map((option) => {
            const selected = option.value === preference;
            return (
              <ListItem
                key={option.value}
                icon={option.icon}
                title={THEME_LABEL[option.value]}
                subtitle={option.subtitle}
                accessibilityRole="radio"
                accessibilityState={{ selected, checked: selected }}
                onPress={() => void setThemePreference(option.value)}
                trailing={
                  selected ? (
                    <Check size={icons.size} color={colors.brand} strokeWidth={2.4} />
                  ) : (
                    <View style={{ width: icons.size }} />
                  )
                }
              />
            );
          })}
        </SettingsGroup>
      </View>
    </Screen>
  );
}
