import { BookOpen, Minus, Plus, Sunrise, type LucideIcon } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppText, Screen, TextButton, Tile } from '@/components';
import {
  formatReminderTime,
  REMINDER_COPY,
  REMINDER_KINDS,
  stepReminderTime,
  type ReminderKind,
  type ReminderSetting,
} from '@/features/reminders/reminders';
import { SettingsGroup } from '@/features/settings/SettingsGroup';
import {
  applyReminder,
  ensureExactAlarms,
  getReminderPermission,
  hasExactAlarms,
  requestReminderPermission,
  sendTestReminder,
  type ReminderPermission,
} from '@/services/reminders';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useToastStore } from '@/state/toastStore';
import { useTheme } from '@/theme';

const ICON: Record<ReminderKind, LucideIcon> = { devotional: Sunrise, reading: BookOpen };

/** Segurar − ou + continua andando: espera inicial e intervalo entre os passos (ms). */
const REPEAT_DELAY = 400;
const REPEAT_INTERVAL = 110;

type Time = { hour: number; minute: number };

/** Xiaomi, Redmi e Poco bloqueiam lembretes de apps fechados sem ajuste manual. */
const IS_XIAOMI = (() => {
  if (Platform.OS !== 'android') return false;
  const c = Platform.constants as { Manufacturer?: string; Brand?: string };
  return /xiaomi|redmi|poco/i.test(`${c.Manufacturer ?? ''} ${c.Brand ?? ''}`);
})();

/**
 * Notificações (D-067, D-070): um grupo "Lembretes diários" com devocional e
 * leitura. Ao ligar, abre o ajuste de horário (− e +, de 15 em 15 minutos);
 * "Pronto" fecha e agenda. Tocar em "Todos os dias às…" reabre o ajuste.
 */
export default function NotificationsScreen() {
  const { spacing } = useTheme();
  const reminders = usePreferencesStore((s) => s.reminders);
  const setReminder = usePreferencesStore((s) => s.setReminder);
  const showToast = useToastStore((s) => s.show);
  const [permission, setPermission] = useState<ReminderPermission | null>(null);
  /** Horário em edição por lembrete (só existe enquanto o ajuste está aberto). */
  const [drafts, setDrafts] = useState<Partial<Record<ReminderKind, Time>>>({});

  const [exact, setExact] = useState(true);

  useEffect(() => {
    getReminderPermission()
      .then(setPermission)
      .catch(() => setPermission(null));
    hasExactAlarms()
      .then(setExact)
      .catch(() => setExact(true));
  }, []);

  const update = useCallback(
    async (kind: ReminderKind, next: ReminderSetting, announce: boolean): Promise<boolean> => {
      if (next.enabled) {
        const result = await requestReminderPermission().catch(() => 'denied' as const);
        setPermission(result);
        if (result !== 'granted') {
          showToast('Permita as notificações do VERBUM para receber lembretes');
          return false;
        }
        setExact(await hasExactAlarms());
      }
      try {
        await applyReminder(kind, next);
        await setReminder(kind, next);
        if (announce && next.enabled) showToast(`Lembrete diário às ${formatReminderTime(next)}`);
        return true;
      } catch {
        showToast('Não foi possível ajustar o lembrete. Tente novamente.');
        return false;
      }
    },
    [setReminder, showToast],
  );

  // Saiu da tela com o ajuste aberto: guarda o horário escolhido mesmo sem "Pronto".
  const pending = useRef({ drafts, reminders, update });
  useEffect(() => {
    pending.current = { drafts, reminders, update };
  }, [drafts, reminders, update]);
  useEffect(
    () => () => {
      const { drafts: open, reminders: saved, update: save } = pending.current;
      for (const kind of REMINDER_KINDS) {
        const time = open[kind];
        const setting = saved[kind];
        if (
          time &&
          setting.enabled &&
          (time.hour !== setting.hour || time.minute !== setting.minute)
        ) {
          void save(kind, { ...setting, ...time }, false);
        }
      }
    },
    [],
  );

  const toggle = async (kind: ReminderKind, enabled: boolean) => {
    const setting = reminders[kind];
    const ok = await update(kind, { ...setting, enabled }, false);
    setDrafts((d) => {
      const next = { ...d };
      if (ok && enabled) next[kind] = { hour: setting.hour, minute: setting.minute };
      else delete next[kind];
      return next;
    });
  };

  const done = async (kind: ReminderKind) => {
    const time = drafts[kind];
    if (!time) return;
    const ok = await update(kind, { ...reminders[kind], ...time }, true);
    if (ok)
      setDrafts((d) => {
        const next = { ...d };
        delete next[kind];
        return next;
      });
  };

  const anyEnabled = REMINDER_KINDS.some((k) => reminders[k].enabled);
  const blocked = permission === 'blocked' || (anyEnabled && permission === 'denied');

  return (
    <Screen withHeader={false} withTabBar={false}>
      <View style={{ gap: spacing.xl }}>
        <SettingsGroup title="Lembretes diários">
          {(['devotional', 'reading'] as const).map((kind) => (
            <ReminderRow
              key={kind}
              kind={kind}
              setting={reminders[kind]}
              draft={drafts[kind]}
              onToggle={(enabled) => void toggle(kind, enabled)}
              onEdit={() =>
                setDrafts((d) => ({
                  ...d,
                  [kind]: { hour: reminders[kind].hour, minute: reminders[kind].minute },
                }))
              }
              onStep={(steps) =>
                setDrafts((d) => {
                  const current = d[kind];
                  return current ? { ...d, [kind]: stepReminderTime(current, steps) } : d;
                })
              }
              onDone={() => void done(kind)}
            />
          ))}
        </SettingsGroup>

        <AppText variant="footnote" color="textSecondary">
          Os lembretes ficam neste aparelho e chegam uma vez por dia. Nada é enviado pela internet.
        </AppText>
        <TextButton
          label="Enviar um lembrete de teste"
          onPress={async () => {
            const result = await requestReminderPermission().catch(() => 'denied' as const);
            setPermission(result);
            if (result !== 'granted') {
              showToast('Permita as notificações do VERBUM para receber lembretes');
              return;
            }
            try {
              await sendTestReminder();
              showToast('Teste agendado: chega em cerca de 10 segundos');
            } catch {
              showToast('Não foi possível enviar o teste. Tente novamente.');
            }
          }}
        />
        {anyEnabled && !exact ? (
          <View style={{ gap: spacing.xs }}>
            <AppText variant="footnote" color="textSecondary">
              Para os lembretes chegarem na hora certa, permita “Alarmes e lembretes” para o VERBUM.
            </AppText>
            <TextButton
              label="Permitir alarmes e lembretes"
              onPress={async () => setExact(await ensureExactAlarms())}
            />
          </View>
        ) : null}
        {IS_XIAOMI ? (
          <View style={{ gap: spacing.xs }}>
            <AppText variant="footnote" color="textSecondary">
              Em celulares Xiaomi, Redmi e Poco, o sistema pode bloquear lembretes de apps fechados.
              Nos ajustes do VERBUM, ative “Início automático” e deixe a bateria em “Sem
              restrições”.
            </AppText>
            <TextButton
              label="Abrir ajustes do VERBUM"
              onPress={() => void Linking.openSettings()}
            />
          </View>
        ) : null}
        {blocked ? (
          <View style={{ gap: spacing.xs }}>
            <AppText variant="footnote" color="danger" accessibilityLiveRegion="polite">
              As notificações do VERBUM estão desativadas no aparelho.
            </AppText>
            <TextButton
              label="Abrir ajustes do aparelho"
              onPress={() => void Linking.openSettings()}
            />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

function ReminderRow({
  kind,
  setting,
  draft,
  onToggle,
  onEdit,
  onStep,
  onDone,
}: {
  kind: ReminderKind;
  setting: ReminderSetting;
  draft: Time | undefined;
  onToggle: (enabled: boolean) => void;
  onEdit: () => void;
  onStep: (steps: number) => void;
  onDone: () => void;
}) {
  const { colors, layout, spacing, opacity } = useTheme();
  const label = REMINDER_COPY[kind].label;
  const editing = setting.enabled && draft !== undefined;
  const subtitle = setting.enabled
    ? `Todos os dias às ${formatReminderTime(editing ? draft : setting)}`
    : 'Desligado';

  return (
    <View style={{ paddingHorizontal: spacing.lg - 1, paddingVertical: spacing.md - 1 }}>
      <View style={[styles.row, { gap: spacing.md, minHeight: layout.touchTarget }]}>
        <Tile icon={ICON[kind]} />
        <View style={styles.flex}>
          <AppText variant="bodyStrong">{label}</AppText>
          {setting.enabled && !editing ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${subtitle}. Alterar horário de ${label}`}
              onPress={onEdit}
              hitSlop={8}
              style={({ pressed }) => ({ opacity: pressed ? opacity.pressed : 1 })}
            >
              <AppText variant="footnote" color="textSecondary">
                {subtitle}
              </AppText>
            </Pressable>
          ) : (
            <AppText variant="footnote" color="textSecondary">
              {subtitle}
            </AppText>
          )}
        </View>
        <Switch
          accessibilityLabel={`Lembrete: ${label}`}
          value={setting.enabled}
          onValueChange={onToggle}
          trackColor={{ false: colors.segmentedTrack, true: colors.brand }}
          thumbColor={colors.surface}
          ios_backgroundColor={colors.segmentedTrack}
        />
      </View>
      {editing ? (
        <View
          style={[
            styles.row,
            {
              gap: spacing.sm,
              marginTop: spacing.sm + 2,
              marginLeft: layout.tileSize + spacing.md,
            },
          ]}
        >
          <View
            style={[
              styles.row,
              styles.stepper,
              { backgroundColor: colors.segmentedTrack, padding: spacing.xxs - 1 },
            ]}
          >
            <StepButton icon={Minus} label="15 minutos antes" onStep={() => onStep(-1)} />
            <AppText
              variant="button"
              accessibilityLiveRegion="polite"
              accessibilityLabel={`Horário ${formatReminderTime(draft)}`}
              style={[styles.time, { minWidth: spacing.xxxl + spacing.xl }]}
            >
              {formatReminderTime(draft)}
            </AppText>
            <StepButton icon={Plus} label="15 minutos depois" onStep={() => onStep(1)} />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Pronto, lembrete de ${label} às ${formatReminderTime(draft)}`}
            onPress={onDone}
            hitSlop={6}
            style={({ pressed }) => [
              styles.done,
              {
                paddingHorizontal: spacing.md,
                backgroundColor: colors.brand,
                opacity: pressed ? opacity.pressed : 1,
              },
            ]}
          >
            <AppText variant="caption" color="textOnBrand">
              Pronto
            </AppText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

/** Botão pequeno de − ou +. Tocar anda 15 minutos; segurar continua andando. */
function StepButton({
  icon: Icon,
  label,
  onStep,
}: {
  icon: LucideIcon;
  label: string;
  onStep: () => void;
}) {
  const { colors, opacity } = useTheme();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  const repeat = () => {
    onStep();
    timer.current = setTimeout(repeat, REPEAT_INTERVAL);
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onStep}
      onLongPress={repeat}
      delayLongPress={REPEAT_DELAY}
      onPressOut={stop}
      hitSlop={7}
      style={({ pressed }) => [
        styles.step,
        { backgroundColor: colors.surface, opacity: pressed ? opacity.pressed : 1 },
      ]}
    >
      <Icon size={15} color={colors.brand} strokeWidth={2.4} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, gap: 2 },
  stepper: { borderRadius: 999 },
  step: {
    width: 34,
    height: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: { textAlign: 'center' },
  done: { marginLeft: 'auto', height: 32, borderRadius: 999, justifyContent: 'center' },
});
