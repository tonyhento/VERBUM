import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText, Button } from '@/components';
import { useTheme } from '@/theme';

export interface JournalNoteBoxProps {
  label: string;
  placeholder: string;
  saveLabel: string;
  /** Texto já salvo no Diário para este devocional e data (para editar). */
  saved: string | null;
  onSave: (body: string) => Promise<void>;
}

const MAX = 10000;

/** Campo opcional para registrar no Diário; salvar de novo atualiza o mesmo registro (D-040). */
export function JournalNoteBox({ label, placeholder, saveLabel, saved, onSave }: JournalNoteBoxProps) {
  const { colors, radii, spacing, text } = useTheme();
  const [body, setBody] = useState(saved ?? '');
  const [savedKey, setSavedKey] = useState(saved);
  const [saving, setSaving] = useState(false);
  if (saved !== savedKey) {
    setSavedKey(saved);
    setBody(saved ?? '');
  }
  const unchanged = body.trim() === (saved ?? '').trim();

  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="bodyStrong">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        value={body}
        onChangeText={setBody}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        multiline
        maxLength={MAX}
        textAlignVertical="top"
        style={[
          styles.input,
          {
            color: colors.textPrimary,
            backgroundColor: colors.surface,
            borderColor: colors.separator,
            borderRadius: radii.input,
            padding: spacing.md,
            fontSize: text.body.fontSize,
            lineHeight: text.body.lineHeight,
          },
        ]}
      />
      <View style={[styles.row, { gap: spacing.md }]}>
        <Button
          label={saved !== null && !unchanged ? 'Atualizar no Diário' : saveLabel}
          variant="soft"
          disabled={!body.trim() || unchanged || saving}
          onPress={async () => {
            setSaving(true);
            try {
              await onSave(body);
            } finally {
              setSaving(false);
            }
          }}
        />
        {saved !== null && unchanged ? (
          <AppText variant="footnote" color="brand" accessibilityLiveRegion="polite">
            Salvo no Diário
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 120, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
});
