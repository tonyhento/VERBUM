import { usePathname, useRouter, type Href } from 'expo-router';
import {
  BookOpen,
  Compass,
  Footprints,
  House,
  NotebookPen,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';
import { BrandLockup } from './BrandMark';

interface SideNavItem {
  label: string;
  icon: LucideIcon;
  href: Href;
  /** Caminhos em que o item fica marcado. */
  match: RegExp;
}

const ITEMS: SideNavItem[] = [
  { label: 'Início', icon: House, href: '/', match: /^\/($|devocional)/ },
  {
    label: 'Bíblia',
    icon: BookOpen,
    href: '/biblia',
    match: /^\/(biblia|livro|leitura|busca)/,
  },
  {
    label: 'Explorar',
    icon: Compass,
    href: '/explorar',
    match: /^\/(explorar|catalogo|categoria|conteudo|plano|salvos)/,
  },
  { label: 'Diário', icon: NotebookPen, href: '/diario', match: /^\/(diario|registro)/ },
  { label: 'Caminhada', icon: Footprints, href: '/caminhada', match: /^\/caminhada/ },
  {
    label: 'Perfil',
    icon: UserRound,
    href: '/perfil',
    match: /^\/(perfil|configuracoes|favoritos|grifos|anotacoes|lumi)/,
  },
];

/**
 * Menu lateral da versão web no computador (D-073), no lugar da barra de abas. Há espaço
 * para Explorar, Diário e Caminhada, que no celular ficam dentro do Perfil (D-058).
 */
export function SideNav() {
  const router = useRouter();
  const path = usePathname();
  const { colors, icons, layout, radii, spacing } = useTheme();
  return (
    <View
      style={[
        styles.nav,
        {
          backgroundColor: colors.surface,
          borderRightColor: colors.separator,
          padding: spacing.xl,
          gap: spacing.xxl,
        },
      ]}
    >
      <BrandLockup />
      <View accessibilityLabel="Navegação" style={{ gap: spacing.xs }}>
        {ITEMS.map(({ label, icon: Icon, href, match }) => {
          const active = match.test(path);
          const color = active ? colors.brand : colors.textSecondary;
          return (
            <Pressable
              key={label}
              accessibilityRole="link"
              aria-current={active ? 'page' : undefined}
              onPress={() => router.navigate(href)}
              style={({ pressed }) => [
                styles.item,
                {
                  minHeight: layout.touchTarget + 2,
                  borderRadius: radii.control,
                  paddingHorizontal: spacing.md,
                  gap: spacing.md,
                  backgroundColor: active
                    ? colors.brandTint
                    : pressed
                      ? colors.pressed
                      : 'transparent',
                },
              ]}
            >
              <Icon
                size={icons.size}
                color={color}
                strokeWidth={active ? icons.strokeWidthActive : icons.strokeWidth}
              />
              <AppText variant={active ? 'bodyStrong' : 'body'} style={{ color }}>
                {label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { width: 248, borderRightWidth: 1 },
  item: { flexDirection: 'row', alignItems: 'center' },
});
