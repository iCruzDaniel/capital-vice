import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';

import type { ActivityView } from '@core/contracts';

import { CategoryFilter } from '../components/CategoryFilter';
import { HoldToConfirm } from '../components/HoldToConfirm';
import { KindToggle } from '../components/KindToggle';
import { NeoButton } from '../components/NeoButton';
import { NeoCard } from '../components/NeoCard';
import { NeoChip } from '../components/NeoChip';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { useToast } from '../components/Toast';
import { formatCents, UNIT_LABEL } from '../format/formatCents';
import { useEconomy } from '../hooks/economy';
import { useHabitForm } from '../navigation/HabitFormHost';
import type { RootTabParamList } from '../navigation/AppNavigator';
import { COLORS, FONTS, RADII, TYPE } from '../theme/tokens';
import { neoSurface } from '../theme/neo';

type Mode = 'EARN' | 'SPEND';

const MODE_OPTIONS = [
  { value: 'EARN' as Mode, label: 'Ganar', hint: 'suma créditos', color: COLORS.green },
  { value: 'SPEND' as Mode, label: 'Gastar', hint: 'los resta', color: COLORS.pink },
];

function ActivityCard({
  activity,
  selected,
  onPress,
}: {
  activity: ActivityView;
  selected: boolean;
  onPress: () => void;
}) {
  const spend = activity.kind === 'SPEND';
  return (
    <NeoCard
      color={selected ? (spend ? COLORS.pink : COLORS.green) : COLORS.white}
      style={styles.card}
      onPress={onPress}
      affordance
      accessibilityLabel={`${activity.name}, ${activity.categoryName}`}
      accessibilityHint={selected ? 'Minimiza el detalle' : 'Abre el detalle para registrar'}
      accessibilityState={{ selected, expanded: selected }}
    >
      <View style={styles.cardText}>
        <Text style={styles.cardTitle}>{activity.name}</Text>
        <Text style={styles.cardSubtitle}>
          {activity.categoryName} · racha {activity.streakDays} d
        </Text>
      </View>
      <NeoChip
        label={`${spend ? '−' : '+'}${formatCents(activity.baseCents)} base`}
        color={selected ? COLORS.white : spend ? COLORS.pink : COLORS.green}
        active
        size={12}
      />
    </NeoCard>
  );
}

const OPEN_MS = 240;
const CLOSE_MS = 180;

/**
 * One surface for open and close. Children mount on open and stay mounted until
 * the close animation finishes, so switching between details animates the old
 * one out while the new one comes in instead of collapsing instantly.
 */
function CollapsibleDetail({
  open,
  onOpened,
  onClosed,
  children,
}: {
  open: boolean;
  onOpened?: () => void;
  onClosed: () => void;
  children: React.ReactNode;
}) {
  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(open);
  const [contentHeight, setContentHeight] = useState(0);
  // Which animation is running (or settled). A new timing only starts on a real
  // open/close change: a re-measure during the collapse must not restart it, or
  // each measurement would add another full duration to the closing.
  const direction = useRef<'open' | 'close'>(open ? 'open' : 'close');
  const callbacks = useRef({ onOpened, onClosed });
  callbacks.current = { onOpened, onClosed };

  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);

  useEffect(() => {
    if (!mounted) return;
    if (open) {
      if (contentHeight === 0 || direction.current === 'open') return;
      direction.current = 'open';
      Animated.timing(progress, {
        toValue: 1,
        duration: OPEN_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished) callbacks.current.onOpened?.();
      });
      return;
    }
    if (direction.current === 'close') {
      // Closed again before the first measurement: nothing was ever shown, so
      // drop the children instead of leaving a mounted surface at height 0.
      if (contentHeight === 0) {
        setMounted(false);
        callbacks.current.onClosed();
      }
      return;
    }
    direction.current = 'close';
    Animated.timing(progress, {
      toValue: 0,
      duration: CLOSE_MS,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (!finished) return;
      setMounted(false);
      setContentHeight(0);
      callbacks.current.onClosed();
    });
  }, [contentHeight, mounted, open, progress]);

  const height = progress.interpolate({ inputRange: [0, 1], outputRange: [0, contentHeight] });
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] });

  return (
    <Animated.View
      style={{ overflow: 'hidden', height, opacity: progress, transform: [{ translateY }] }}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
    >
      {mounted ? (
        <View
          style={styles.detailWrap}
          onLayout={(event) => {
            // Only measure while open: a layout report during the collapse would
            // resize the surface mid-animation.
            if (!open) return;
            const next = event.nativeEvent.layout.height;
            if (next !== contentHeight) setContentHeight(next);
          }}
        >
          {children}
        </View>
      ) : null}
    </Animated.View>
  );
}

/**
 * Registration surface for one habit. The quantity lives here, so a detail that
 * is closing keeps its own number while the next one opens.
 */
function HabitDetail({ activity, onClose }: { activity: ActivityView; onClose: () => void }) {
  const eco = useEconomy();
  const { openHabitForm } = useHabitForm();
  const { showToast } = useToast();
  const [qty, setQty] = useState(String(activity.refAmount));
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const repeatTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);

  const qtyValue = Number(qty.replace(',', '.'));
  const canConfirm = Number.isFinite(qtyValue) && qtyValue > 0 && !busy;
  const unit = activity.unit;

  const stopRepeat = useCallback(() => {
    if (!repeatTimer.current) return;
    clearTimeout(repeatTimer.current);
    repeatTimer.current = null;
  }, []);

  useEffect(() => stopRepeat, [stopRepeat]);
  useEffect(() => {
    if (busy) stopRepeat();
  }, [busy, stopRepeat]);

  const stepQty = useCallback((delta: number) => {
    setQty((current) => {
      const parsed = Number(current.replace(',', '.'));
      const base = Number.isFinite(parsed) ? parsed : 0;
      return String(Number(Math.max(1, base + delta).toFixed(2)));
    });
  }, []);

  const startRepeat = useCallback(
    (delta: number) => {
      stopRepeat();
      stepQty(delta);
      let delay = 220;
      const tick = () => {
        stepQty(delta);
        delay = Math.max(55, Math.round(delay * 0.78));
        repeatTimer.current = setTimeout(tick, delay);
      };
      repeatTimer.current = setTimeout(tick, delay);
    },
    [stepQty, stopRepeat],
  );

  const confirm = async () => {
    if (!canConfirm) return;
    setBusy(true);
    try {
      const action = activity.kind === 'EARN' ? eco.registerGain : eco.registerSpend;
      const result = await action(activity.id, qtyValue);
      const amount = formatCents(Math.abs(result.tx.amount));
      const debtPaid = Math.max(0, result.debtBefore - result.debtAfter);
      setQty(String(activity.refAmount));
      showToast({
        message:
          activity.kind === 'EARN'
            ? debtPaid > 0
              ? `Listo: ${amount} por «${activity.name}»; ${formatCents(debtPaid)} se abonaron a tu deuda.`
              : `Listo: +${amount} a tu saldo por «${activity.name}».`
            : `Listo: ${amount} gastados en «${activity.name}».`,
        tone: 'success',
      });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'No se pudo registrar.',
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <NeoCard style={styles.qtyCard}>
      <View style={styles.qtyHeader}>
        <Text style={styles.qtyLabel} numberOfLines={1}>
          {activity.name}
        </Text>
        <View style={styles.qtyChips}>
          <NeoChip label={`Peso ${activity.weight} / 5`} size={11} />
          <NeoChip
            label="Cerrar"
            onPress={() => {
              setMenuOpen(false);
              onClose();
            }}
            size={11}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Más opciones del hábito"
            accessibilityHint="Abre la opción para editar el hábito"
            accessibilityState={{ expanded: menuOpen }}
            hitSlop={6}
            onPress={() => setMenuOpen(true)}
            style={({ pressed }) => [styles.moreButton, pressed && styles.moreButtonPressed]}
          >
            <View style={styles.moreDot} />
            <View style={styles.moreDot} />
            <View style={styles.moreDot} />
          </Pressable>
        </View>
      </View>
      <Text style={styles.preview}>
        Referencia: {activity.refAmount} {UNIT_LABEL[unit]} ·{' '}
        {formatCents(activity.baseCents)} por registro completo.
      </Text>
      <View style={styles.stepper}>
        <NeoButton
          label="−"
          variant="white"
          disabled={busy}
          onPressIn={() => {
            longPressed.current = false;
          }}
          onLongPress={() => {
            longPressed.current = true;
            startRepeat(-1);
          }}
          onPressOut={stopRepeat}
          onPress={() => {
            if (!longPressed.current) stepQty(-1);
          }}
          delayLongPress={320}
          accessibilityHint="Mantén presionado para bajar más rápido"
          style={styles.stepButton}
        />
        <TextInput
          value={qty}
          onChangeText={(text) => setQty(text.replace(/[^0-9.,]/g, ''))}
          keyboardType="decimal-pad"
          maxLength={6}
          editable={!busy}
          selectTextOnFocus
          accessibilityLabel={`Cantidad de ${activity.name} a registrar`}
          style={styles.qtyInput}
        />
        <NeoButton
          label="+"
          variant="white"
          disabled={busy}
          onPressIn={() => {
            longPressed.current = false;
          }}
          onLongPress={() => {
            longPressed.current = true;
            startRepeat(1);
          }}
          onPressOut={stopRepeat}
          onPress={() => {
            if (!longPressed.current) stepQty(1);
          }}
          delayLongPress={320}
          accessibilityHint="Mantén presionado para subir más rápido"
          style={styles.stepButton}
        />
      </View>
      <Text style={styles.preview}>
        El peso se ajusta una vez al mes; te avisaremos con un recordatorio.
      </Text>
      <HoldToConfirm
        label={`Registrar ${qty} ${UNIT_LABEL[unit]}`}
        tone={activity.kind === 'SPEND' ? 'pink' : 'green'}
        disabled={!canConfirm}
        onComplete={confirm}
      />
      {menuOpen ? (
        <>
          <Pressable
            accessible={false}
            style={styles.menuBackdrop}
            onPress={() => setMenuOpen(false)}
          />
          <View style={styles.moreMenu}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Editar hábito"
              onPress={() => {
                setMenuOpen(false);
                openHabitForm({ mode: 'editAll', activityId: activity.id });
              }}
              style={({ pressed }) => [styles.moreMenuItem, pressed && styles.moreMenuItemPressed]}
            >
              <Text style={styles.moreMenuText}>Editar hábito</Text>
            </Pressable>
          </View>
        </>
      ) : null}
    </NeoCard>
  );
}

export function RegisterScreen() {
  const route = useRoute<RouteProp<RootTabParamList, 'Registrar'>>();
  const eco = useEconomy();
  const { openHabitForm } = useHabitForm();

  const [mode, setMode] = useState<Mode>(route.params?.mode ?? 'EARN');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const listTop = useRef(0);
  const offsets = useRef<Record<string, number>>({});

  const categories = eco.dashboard?.categories ?? [];
  const activities = eco.dashboard?.activities ?? [];

  const visible = activities.filter(
    (activity) =>
      activity.kind === mode &&
      (!categoryId || activity.categoryIds.includes(categoryId)),
  );

  const changeMode = (next: Mode) => {
    setMode(next);
    setSelectedId(null);
    setDetailOpen(false);
  };

  // The tab screen stays mounted, so the mode requested from Inicio must be
  // applied whenever new params arrive, not only on first mount. Depend on the
  // params object: pressing the same mode again still produces a fresh object.
  useEffect(() => {
    const requested = route.params?.mode;
    if (!requested) return;
    setMode(requested);
    setSelectedId(null);
    setDetailOpen(false);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [route.params]);

  const closeDetail = useCallback(() => setDetailOpen(false), []);

  // A closing detail must only clear the selection when it is still the selected
  // one; when the user opens another habit it already stopped being selected.
  const selectedRef = useRef<string | null>(null);
  useEffect(() => {
    selectedRef.current = selectedId;
  }, [selectedId]);

  const handleClosed = useCallback((id: string) => {
    if (selectedRef.current !== id) return;
    setSelectedId(null);
    setDetailOpen(false);
  }, []);

  // Reveal the card once the expansion finished: at that point every open and
  // closing height has settled, so the scroll target is the real one.
  const revealCard = useCallback((id: string) => {
    const top = listTop.current + (offsets.current[id] ?? 0);
    scrollRef.current?.scrollTo({ y: Math.max(0, top - 12), animated: true });
  }, []);

  const select = useCallback(
    (activity: ActivityView) => {
      if (activity.id === selectedId) {
        setDetailOpen(false);
        return;
      }
      setSelectedId(activity.id);
      setDetailOpen(true);
    },
    [selectedId],
  );

  return (
    <Screen testID="register-screen" scrollRef={scrollRef}>
      <ScreenHeader
        title="Registrar"
        action={
          <NeoChip
            label="+ Nuevo hábito"
            onPress={() => openHabitForm({ mode: 'create', defaultKind: mode })}
            size={12}
          />
        }
      />

      <KindToggle options={MODE_OPTIONS} value={mode} onChange={changeMode} />

      <CategoryFilter
        items={[
          { key: 'all', label: 'Todos' },
          ...categories.map((category) => ({ key: category.id, label: category.name })),
        ]}
        value={categoryId ?? 'all'}
        onChange={(key) => {
          setCategoryId(key === 'all' ? null : key);
          setSelectedId(null);
          setDetailOpen(false);
        }}
      />

      <View
        style={styles.list}
        onLayout={(event) => {
          listTop.current = event.nativeEvent.layout.y;
        }}
      >
        {visible.length === 0 ? (
          <Text style={styles.empty}>
            No hay hábitos {mode === 'EARN' ? 'beneficiosos' : 'de vicio'} en esta categoría. Crea uno
            con “Nuevo hábito”.
          </Text>
        ) : (
          visible.map((activity) => (
            <View
              key={activity.id}
              onLayout={(event) => {
                offsets.current[activity.id] = event.nativeEvent.layout.y;
              }}
            >
              <ActivityCard
                activity={activity}
                selected={activity.id === selectedId}
                onPress={() => select(activity)}
              />
              <CollapsibleDetail
                open={activity.id === selectedId && detailOpen}
                onOpened={() => revealCard(activity.id)}
                onClosed={() => handleClosed(activity.id)}
              >
                <HabitDetail activity={activity} onClose={closeDetail} />
              </CollapsibleDetail>
            </View>
          ))
        )}
      </View>

      <Text style={styles.reminder}>
        Toca un hábito para desplegar su registro. Cada hábito te recuerda una vez al mes que
        revises su peso.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardText: { flex: 1 },
  cardTitle: { fontFamily: FONTS.bodyBold, fontSize: 16, color: COLORS.ink },
  cardSubtitle: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.ink, opacity: 0.75 },
  empty: { fontFamily: FONTS.body, fontSize: 13, lineHeight: 19, color: COLORS.ink, opacity: 0.8 },
  detailWrap: { paddingTop: 8, paddingBottom: 2 },
  qtyCard: { gap: 10 },
  qtyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  qtyChips: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  moreButton: {
    width: 30,
    height: 30,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: RADII.chip,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  moreButtonPressed: { opacity: 0.65 },
  moreDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: COLORS.ink },
  menuBackdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 1 },
  moreMenu: {
    ...neoSurface,
    position: 'absolute',
    top: 38,
    right: 0,
    zIndex: 2,
    elevation: 8,
    minWidth: 164,
    padding: 4,
  },
  moreMenuItem: { paddingHorizontal: 12, paddingVertical: 11, borderRadius: RADII.input },
  moreMenuItemPressed: { backgroundColor: COLORS.bg },
  moreMenuText: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.ink },
  qtyLabel: { flex: 1, fontFamily: FONTS.bodyBold, fontSize: 15, color: COLORS.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepButton: { width: 56 },
  qtyInput: {
    flex: 1,
    height: 56,
    borderWidth: 3,
    borderColor: COLORS.ink,
    borderRadius: RADII.input,
    backgroundColor: COLORS.white,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontFamily: FONTS.heading,
    fontSize: 28,
    color: COLORS.ink,
    paddingHorizontal: 8,
    paddingVertical: 0,
  },
  preview: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 17, color: COLORS.ink, opacity: 0.75 },
  reminder: { fontFamily: FONTS.body, fontSize: 11, lineHeight: 16, color: COLORS.ink, opacity: 0.6 },
});
