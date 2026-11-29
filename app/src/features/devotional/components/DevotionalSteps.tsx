import { Check, HeartHandshake } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { AppText, Button, TextButton } from '@/components';
import { VerseItem, type ReaderAppearance } from '@/features/bible/components/VerseItem';
import { formatRange, formatRef } from '@/features/bible/reference';
import { stripEditorialBrackets } from '@/features/bible/verseText';
import { useTheme } from '@/theme';
import type { Verse } from '@/types/bible';
import type { ChapterAnnotations } from '@/types/userData';

import { coverFor, type Devotional } from '../content';
import { JournalNoteBox } from './JournalNoteBox';

const Eyebrow = ({ children }: { children: ReactNode }) => (
  <AppText variant="eyebrow" color="textSecondary">
    {children}
  </AppText>
);

/** Etapa 1 — Palavra: capa, título, versículo central (do SQLite) e introdução, se houver. */
export function WordStep({ devotional, verseText }: { devotional: Devotional; verseText: string | null }) {
  const { colors, radii, spacing } = useTheme();
  const cover = coverFor(devotional);
  return (
    <View style={{ gap: spacing.lg }}>
      <View style={[styles.cover, { borderRadius: radii.sheet, backgroundColor: colors.imagePlaceholder }]}>
        {cover.source ? (
          <Image
            source={cover.source}
            accessible
            accessibilityRole="image"
            accessibilityLabel={cover.alt}
            resizeMode="cover"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
      </View>
      <AppText variant="hero" accessibilityRole="header">
        {devotional.title}
      </AppText>
      <View style={{ gap: spacing.sm }}>
        <AppText variant="quote">
          {verseText ? `“${stripEditorialBrackets(verseText)}”` : 'Abrindo a Palavra…'}
        </AppText>
        <AppText variant="bodyStrong" color="brand">
          {formatRef(devotional.reference)}
        </AppText>
      </View>
      {devotional.intro ? <AppText>{devotional.intro}</AppText> : null}
    </View>
  );
}

/** Etapa 2 — Leitura: o trecho do SQLite com as mesmas ações do leitor. */
export function ReadingStep(props: {
  devotional: Devotional;
  verses: Verse[];
  annotations: ChapterAnnotations | undefined;
  appearance: ReaderAppearance;
  notedVerses: Set<number>;
  isSelected: (verse: number) => boolean;
  onVersePress: (verse: number) => void;
  onOpenChapter: () => void;
}) {
  const { spacing } = useTheme();
  const { reading } = props.devotional;
  return (
    <View style={{ gap: spacing.md }}>
      <Eyebrow>Leitura</Eyebrow>
      <AppText variant="title" accessibilityRole="header">
        {formatRange(reading)}
      </AppText>
      <View>
        {props.verses.map((v) => (
          <VerseItem
            key={v.verse}
            verse={v.verse}
            text={v.text}
            appearance={props.appearance}
            highlight={props.annotations?.highlights.get(v.verse)}
            favorite={props.annotations?.favorites.has(v.verse)}
            hasNote={props.notedVerses.has(v.verse)}
            selected={props.isSelected(v.verse)}
            onPress={props.onVersePress}
          />
        ))}
      </View>
      <AppText variant="footnote" color="textSecondary">
        Toque num versículo para grifar, favoritar ou levar ao Diário.
        {reading.provisional ? ' Trecho sugerido; a seleção editorial ainda está em revisão.' : ''}
      </AppText>
      <TextButton label="Abrir capítulo completo" onPress={props.onOpenChapter} />
    </View>
  );
}

/** Etapa 3 — Reflexão: texto existente, pergunta (se houver) e registro opcional no Diário. */
export function ReflectionStep(props: {
  devotional: Devotional;
  saved: string | null;
  onSave: (body: string) => Promise<void>;
}) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.lg }}>
      <Eyebrow>Para refletir</Eyebrow>
      <AppText variant="passage">{props.devotional.reflection}</AppText>
      {props.devotional.reflectionQuestion ? (
        <AppText variant="bodyStrong">{props.devotional.reflectionQuestion}</AppText>
      ) : null}
      <JournalNoteBox
        label="O que ficou com você? (opcional)"
        placeholder="Escreva, se quiser. Você pode continuar sem escrever."
        saveLabel="Salvar no Diário"
        saved={props.saved}
        onSave={props.onSave}
      />
    </View>
  );
}

/**
 * Etapa 4 — Oração. Enquanto não houver oração revisada (D-020), mostra só
 * um convite à oração pessoal; quando `prayer` existir nos dados, ela aparece
 * aqui sem mudar o fluxo.
 */
export function PrayerStep(props: {
  devotional: Devotional;
  saved: string | null;
  onSave: (body: string) => Promise<void>;
}) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ gap: spacing.lg }}>
      <Eyebrow>Oração</Eyebrow>
      {props.devotional.prayer ? (
        <AppText variant="quote">{props.devotional.prayer}</AppText>
      ) : (
        <View style={{ gap: spacing.md }}>
          <View style={[styles.icon, { backgroundColor: colors.brandTint }]}>
            <HeartHandshake size={26} color={colors.brand} strokeWidth={1.8} />
          </View>
          <AppText variant="title" accessibilityRole="header">
            Um momento de oração pessoal
          </AppText>
          <AppText>
            Fale com Deus com suas próprias palavras, sobre o que leu e o que está vivendo. Fique o tempo que precisar.
          </AppText>
        </View>
      )}
      <JournalNoteBox
        label="Registrar uma oração no Diário (opcional)"
        placeholder="Escreva sua oração, se quiser guardá-la."
        saveLabel="Salvar oração no Diário"
        saved={props.saved}
        onSave={props.onSave}
      />
    </View>
  );
}

/** Encerramento: breve, sem pontos, rankings ou confetes. */
export function CompletionView(props: { isToday: boolean; onHome: () => void; onReview: () => void }) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ gap: spacing.lg, alignItems: 'center', paddingTop: spacing.xxl }}>
      <View style={[styles.done, { backgroundColor: colors.brandTint }]}>
        <Check size={30} color={colors.brand} strokeWidth={2.5} />
      </View>
      <AppText variant="hero" accessibilityRole="header" style={styles.center}>
        {props.isToday ? 'Seu momento de hoje está guardado' : 'Seu momento está guardado'}
      </AppText>
      <AppText color="textSecondary" style={styles.center}>
        Obrigado por reservar este tempo. Você pode voltar a este devocional quando quiser.
      </AppText>
      <View style={{ alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.md }}>
        <Button label="Voltar ao início" fullWidth onPress={props.onHome} />
        <Button label="Rever devocional" variant="soft" fullWidth onPress={props.onReview} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { height: 220, overflow: 'hidden' },
  icon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  done: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
});
