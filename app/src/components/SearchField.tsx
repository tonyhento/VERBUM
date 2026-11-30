import { Search, X } from 'lucide-react-native';
import { forwardRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';

export interface SearchFieldProps extends Omit<TextInputProps, 'style'> {
  /** Sem `onChangeText`, vira um botão que leva à tela de busca. */
  onPressPlaceholder?: () => void;
  onClear?: () => void;
}

/** Campo de busca (#passage-query do protótipo): 48 pt, raio 14, borda fina. */
export const SearchField = forwardRef<ComponentRef<typeof TextInput>, SearchFieldProps>(
  function SearchField({ onPressPlaceholder, onClear, placeholder, value, accessibilityHint, ...props }, ref) {
    const { colors, radii, spacing, icons, text } = useTheme();
    const frame = {
      minHeight: 48,
      borderRadius: radii.input,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.separator,
      backgroundColor: colors.surface,
      paddingHorizontal: spacing.md + 2,
      gap: spacing.sm,
    };
    const icon = (
      <Search size={icons.sizeSmall} color={colors.textSecondary} strokeWidth={icons.strokeWidth} />
    );

    if (onPressPlaceholder) {
      return (
        <Pressable
          accessibilityRole="search"
          accessibilityLabel={placeholder ?? 'Buscar'}
          accessibilityHint={accessibilityHint ?? 'Abre a busca na Bíblia'}
          onPress={onPressPlaceholder}
          style={[styles.row, frame]}
        >
          {icon}
          <AppText color="textSecondary" numberOfLines={1} style={styles.flex}>
            {placeholder}
          </AppText>
        </Pressable>
      );
    }

    return (
      <View style={[styles.row, frame]}>
        {icon}
        <TextInput
          ref={ref}
          value={value}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          clearButtonMode="never"
          accessibilityLabel={placeholder ?? 'Buscar'}
          style={[
            styles.flex,
            {
              color: colors.textPrimary,
              fontSize: text.body.fontSize,
              paddingVertical: spacing.sm,
            },
          ]}
          {...props}
        />
        {value && onClear ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpar busca"
            hitSlop={10}
            onPress={onClear}
          >
            <X
              size={icons.sizeSmall}
              color={colors.textSecondary}
              strokeWidth={icons.strokeWidth}
            />
          </Pressable>
        ) : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
