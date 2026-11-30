import { useState } from 'react';
import { Image, View, type LayoutChangeEvent } from 'react-native';

import { useTheme } from '@/theme';

import { coverFor, type Devotional } from '../content';

export interface CoverImageProps {
  devotional: Devotional;
  /** Altura mínima e máxima em pt; a altura real segue a proporção da imagem. */
  min?: number;
  max?: number;
  radius?: number;
}

/**
 * Capa do devocional como parte da composição (não fundo do cartão): a altura
 * acompanha a proporção da própria imagem dentro de limites, para as capas
 * panorâmicas não virarem uma faixa vazia e as mais altas não dominarem a tela.
 * Sem imagem, mostra só o fundo verde do protótipo (.hero-image).
 */
export function CoverImage({ devotional, min = 118, max = 176, radius = 0 }: CoverImageProps) {
  const { colors } = useTheme();
  const cover = coverFor(devotional);
  const [width, setWidth] = useState(0);
  const height = width ? Math.max(min, Math.min(max, Math.round(width / cover.aspect))) : min;
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View
      onLayout={onLayout}
      style={{ height, overflow: 'hidden', backgroundColor: colors.imagePlaceholder, borderRadius: radius }}
    >
      {cover.source && width ? (
        <Image
          source={cover.source}
          accessible
          accessibilityRole="image"
          accessibilityLabel={cover.alt}
          resizeMode="cover"
          style={{ width, height }}
        />
      ) : null}
    </View>
  );
}
