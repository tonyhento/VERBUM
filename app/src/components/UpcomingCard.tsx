import { View } from 'react-native';

import { useTheme } from '@/theme';

import { AppText } from './AppText';
import { Card } from './Card';
import { Chip } from './Chip';

/**
 * Aviso honesto de área ainda não implementada. Usado apenas enquanto a etapa
 * correspondente do roadmap não é concluída — nunca simula funcionalidade.
 */
export function UpcomingCard({
  stage,
  title,
  description,
}: {
  stage: string;
  title: string;
  description: string;
}) {
  const { spacing } = useTheme();
  return (
    <Card>
      <View style={{ gap: spacing.sm }}>
        <Chip label={stage} />
        <AppText variant="title">{title}</AppText>
        <AppText color="textSecondary">{description}</AppText>
      </View>
    </Card>
  );
}
