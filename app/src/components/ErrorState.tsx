import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

export interface ErrorStateProps {
  title: string;
  message: string;
  /** Detalhe técnico — exibido apenas em desenvolvimento. */
  detail?: string;
  retryLabel?: string;
  onRetry?: () => void;
}

/**
 * Estado de erro calmo e acionável. Nunca culpa a pessoa e nunca expõe
 * detalhes técnicos em produção.
 */
export function ErrorState({
  title,
  message,
  detail,
  retryLabel = 'Tentar novamente',
  onRetry,
}: ErrorStateProps) {
  const { spacing } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={[styles.root, { gap: spacing.md, paddingVertical: spacing.xxl }]}
    >
      <AppText variant="title" accessibilityRole="header" style={styles.center}>
        {title}
      </AppText>
      <AppText color="textSecondary" style={[styles.center, styles.copy]}>
        {message}
      </AppText>
      {__DEV__ && detail ? (
        <AppText variant="footnote" color="textSecondary" style={styles.center}>
          {detail}
        </AppText>
      ) : null}
      {onRetry ? <Button label={retryLabel} onPress={onRetry} variant="soft" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  copy: { maxWidth: 320 },
});
