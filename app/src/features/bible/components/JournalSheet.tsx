import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText, BottomSheet, Button, Card, TextButton } from '@/components';
import { useTheme } from '@/theme';

export interface JournalSheetProps {
  visible: boolean;
  reference: string;
  quotedText: string;
  onSave: (reflection: string) => Promise<void> | void;
  onClose: () => void;
}

/** Adicionar ao Diário: citação congelada + reflexão pessoal opcional. */
export function JournalSheet({
  visible,
  reference,
  quotedText,
  onSave,
  onClose,
}: JournalSheetProps) {
  const { colors, layout, radii, spacing, text } = useTheme();
  const [reflection, setReflection] = useState('');
  const [saving, setSaving] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setReflection('');
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Adicionar ao Diário"
      testID="journal-sheet"
    >
      <View
        style={{ paddingHorizontal: layout.screenPadding, gap: spacing.md, paddingTop: spacing.xs }}
      >
        <Card tone="verse" style={{ padding: spacing.lg }}>
          <AppText variant="passage" numberOfLines={6}>
            {quotedText}
          </AppText>
          <AppText variant="button" color="brand" style={{ marginTop: spacing.sm }}>
            {reference}
          </AppText>
        </Card>
        <TextInput
          accessibilityLabel="Sua reflexão (opcional)"
          value={reflection}
          onChangeText={setReflection}
          placeholder="O que ficou com você? (opcional)"
          placeholderTextColor={colors.textSecondary}
          multiline
          maxLength={10000}
          textAlignVertical="top"
          style={[
            styles.input,
            {
              color: colors.textPrimary,
              borderColor: colors.separator,
              borderRadius: radii.input,
              padding: spacing.md,
              fontSize: text.body.fontSize,
              lineHeight: text.body.lineHeight,
            },
          ]}
        />
        <Button
          label="Salvar no Diário"
          disabled={saving}
          onPress={async () => {
            setSaving(true);
            await onSave(reflection);
          }}
          fullWidth
        />
        <TextButton label="Cancelar" onPress={onClose} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 110, maxHeight: 220, borderWidth: StyleSheet.hairlineWidth * 2 },
});
