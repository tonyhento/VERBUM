import { useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';

import { AppText, BottomSheet, Button, TextButton } from '@/components';
import { useTheme } from '@/theme';

const MAX = 5000;

export interface NoteEditorSheetProps {
  visible: boolean;
  /** Referência exibida, ex.: "João 3:16". */
  reference: string;
  initialBody?: string;
  /** Existe uma anotação a editar (mostra "Excluir"). */
  editing: boolean;
  onSave: (body: string) => Promise<void> | void;
  onDelete?: () => Promise<void> | void;
  onClose: () => void;
}

/** Criar, editar e excluir uma anotação presa a um versículo ou trecho. */
export function NoteEditorSheet({
  visible,
  reference,
  initialBody = '',
  editing,
  onSave,
  onDelete,
  onClose,
}: NoteEditorSheetProps) {
  const { colors, layout, radii, spacing, text } = useTheme();
  const [body, setBody] = useState(initialBody);
  const [saving, setSaving] = useState(false);
  // Reinicia o campo ao abrir (ajuste de estado durante a renderização).
  const key = `${visible}:${initialBody}`;
  const [prevKey, setPrevKey] = useState(key);
  if (key !== prevKey) {
    setPrevKey(key);
    setBody(initialBody);
    setSaving(false);
  }

  const confirmDelete = () =>
    Alert.alert('Excluir anotação?', 'A exclusão não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => onDelete?.() },
    ]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={editing ? 'Editar anotação' : 'Nova anotação'}
      testID="note-editor"
    >
      <View
        style={{ paddingHorizontal: layout.screenPadding, gap: spacing.md, paddingTop: spacing.xs }}
      >
        <AppText variant="eyebrow" color="textSecondary">
          {reference}
        </AppText>
        <TextInput
          accessibilityLabel="Texto da anotação"
          value={body}
          onChangeText={setBody}
          placeholder="Escreva sua anotação"
          placeholderTextColor={colors.textSecondary}
          multiline
          autoFocus
          maxLength={MAX}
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
          label="Salvar anotação"
          disabled={!body.trim() || saving}
          onPress={async () => {
            setSaving(true);
            await onSave(body);
          }}
          fullWidth
        />
        <View style={styles.row}>
          <TextButton label="Cancelar" onPress={onClose} />
          {editing && onDelete ? (
            <TextButton label="Excluir anotação" onPress={confirmDelete} />
          ) : null}
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 140, maxHeight: 260, borderWidth: StyleSheet.hairlineWidth * 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
});
