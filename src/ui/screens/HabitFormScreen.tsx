import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { ActivityPatch, NewActivityInput } from '@core/contracts';
import type { ActivityKind, Unit, Weight } from '@core/types';

import { KindToggle, type KindOption } from '../components/KindToggle';
import { NeoButton } from '../components/NeoButton';
import { NeoChip } from '../components/NeoChip';
import { NeoInput } from '../components/NeoInput';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { WeightPicker } from '../components/WeightPicker';
import { useEconomy } from '../hooks/economy';
import { COLORS, FONTS, RADII, TYPE } from '../theme/tokens';

export type HabitFormMode = 'create' | 'editAll' | 'editWeight';

interface HabitFormScreenProps {
  mode: HabitFormMode;
  activityId?: string;
  defaultKind?: ActivityKind;
  onClose: () => void;
  onSaved: () => void;
}

const UNITS: { value: Unit; label: string }[] = [
  { value: 'MIN', label: 'minutos' },
  { value: 'REPS', label: 'reps' },
  { value: 'COUNT', label: 'veces' },
  { value: 'CUSTOM', label: 'unidades' },
];

const KIND_OPTIONS: KindOption<ActivityKind>[] = [
  { value: 'EARN', label: 'Beneficio', hint: 'suma créditos', color: COLORS.green },
  { value: 'SPEND', label: 'Vicio', hint: 'los resta', color: COLORS.pink },
];

const TITLES: Record<HabitFormMode, string> = {
  create: 'Nuevo hábito',
  editAll: 'Editar hábito',
  editWeight: 'Revisar peso',
};

export function HabitFormScreen({
  mode,
  activityId,
  defaultKind = 'EARN',
  onClose,
  onSaved,
}: HabitFormScreenProps) {
  const eco = useEconomy();
  const activities = eco.dashboard?.activities ?? [];
  const categories = eco.dashboard?.categories ?? [];
  const activity = activityId ? activities.find((item) => item.id === activityId) ?? null : null;

  const weightOnly = mode === 'editWeight';
  const editing = mode !== 'create';

  const [kind, setKind] = React.useState<ActivityKind>(activity?.kind ?? defaultKind);
  const [name, setName] = React.useState(activity?.name ?? '');
  const [categoryId, setCategoryId] = React.useState<string | null>(activity?.categoryId ?? null);
  const [weight, setWeight] = React.useState<Weight>(activity?.weight ?? 3);
  const [unit, setUnit] = React.useState<Unit>(activity?.unit ?? 'MIN');
  const [refAmount, setRefAmount] = React.useState(String(activity?.refAmount ?? 30));
  const [dailyFullCount, setDailyFullCount] = React.useState(String(activity?.dailyFullCount ?? 2));
  const [weeklyTarget, setWeeklyTarget] = React.useState(
    activity?.weeklyTarget === null || activity?.weeklyTarget === undefined ? '' : String(activity.weeklyTarget),
  );
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const leaves = categories.filter(
    (category) => !categories.some((child) => child.parentId === category.id),
  );
  const effectiveCategory = categoryId ?? leaves[0]?.id ?? null;

  const refValue = Math.round(Number(refAmount.replace(',', '.')));
  const fullValue = Math.round(Number(dailyFullCount.replace(',', '.')));
  const weeklyValue = weeklyTarget.trim() === '' ? null : Math.round(Number(weeklyTarget));
  const fieldsValid =
    name.trim().length >= 2 &&
    effectiveCategory !== null &&
    Number.isFinite(refValue) &&
    refValue > 0 &&
    Number.isFinite(fullValue) &&
    fullValue > 0 &&
    (weeklyValue === null || (Number.isFinite(weeklyValue) && weeklyValue > 0));
  const valid = weightOnly ? Boolean(activity) : fieldsValid;

  const save = async () => {
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === 'create' && effectiveCategory) {
        const input: NewActivityInput = {
          categoryId: effectiveCategory,
          kind,
          name: name.trim(),
          weight,
          unit,
          refAmount: refValue,
          dailyFullCount: fullValue,
          weeklyTarget: weeklyValue,
        };
        await eco.createActivity(input);
      } else if (mode === 'editWeight' && activityId) {
        await eco.changeWeight(activityId, weight);
      } else if (mode === 'editAll' && activityId && activity) {
        if (weight !== activity.weight) {
          await eco.changeWeight(activityId, weight);
        }
        const patch: ActivityPatch = {
          name: name.trim(),
          categoryId: effectiveCategory ?? undefined,
          unit,
          refAmount: refValue,
          dailyFullCount: fullValue,
          weeklyTarget: weeklyValue,
        };
        await eco.updateActivity(activityId, patch);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el hábito.');
    } finally {
      setBusy(false);
    }
  };

  if (editing && !activity) {
    return (
      <Modal visible animationType="slide" onRequestClose={onClose}>
        <Screen>
          <ScreenHeader
            title="Hábito no disponible"
            action={<NeoChip label="Cerrar" onPress={onClose} size={12} />}
          />
          <Text style={styles.subtitle}>Ese hábito ya no existe o fue archivado.</Text>
        </Screen>
      </Modal>
    );
  }

  const saveLabel =
    mode === 'create' ? 'Crear hábito' : weightOnly ? 'Guardar peso' : 'Guardar cambios';

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <Screen>
        <ScreenHeader
          title={TITLES[mode]}
          subtitle={
            weightOnly
              ? 'Solo el peso. El resto se ajusta desde «Editar hábito».'
              : editing
                ? 'Corrige cualquier dato de este hábito.'
                : 'Define cómo se gana o se paga este hábito.'
          }
          action={<NeoChip label="Cerrar" onPress={onClose} size={12} />}
        />

        <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>
          <Text style={styles.label}>Tipo</Text>
          <KindToggle
            options={KIND_OPTIONS}
            value={kind}
            onChange={setKind}
            disabled={editing}
          />

          <NeoInput
            label="Nombre"
            value={name}
            onChangeText={setName}
            placeholder="Correr"
            maxLength={40}
            editable={!weightOnly}
          />

          <Text style={styles.label}>Categoría</Text>
          <View style={styles.wrap}>
            {leaves.map((category) => (
              <NeoChip
                key={category.id}
                label={category.name}
                active={effectiveCategory === category.id}
                onPress={weightOnly ? undefined : () => setCategoryId(category.id)}
              />
            ))}
          </View>

          <Text style={styles.label}>Peso</Text>
          <WeightPicker value={weight} onChange={setWeight} />
          {weightOnly ? (
            <Text style={styles.helper}>
              Un cambio por mes como máximo. Solo afecta registros futuros.
            </Text>
          ) : null}

          <Text style={styles.label}>Unidad</Text>
          <View style={styles.wrap}>
            {UNITS.map((option) => (
              <NeoChip
                key={option.value}
                label={option.label}
                active={unit === option.value}
                onPress={weightOnly ? undefined : () => setUnit(option.value)}
              />
            ))}
          </View>

          <View style={styles.pair}>
            <NeoInput
              label="Referencia"
              value={refAmount}
              onChangeText={setRefAmount}
              keyboardType="number-pad"
              maxLength={4}
              editable={!weightOnly}
            />
            <NeoInput
              label="Completos/día"
              value={dailyFullCount}
              onChangeText={setDailyFullCount}
              keyboardType="number-pad"
              maxLength={2}
              editable={!weightOnly}
            />
          </View>

          <NeoInput
            label="Meta semanal (opcional)"
            value={weeklyTarget}
            onChangeText={setWeeklyTarget}
            keyboardType="number-pad"
            maxLength={2}
            placeholder="4"
            editable={!weightOnly}
          />

          {!weightOnly ? (
            <Text style={styles.helper}>
              La referencia define cuántas unidades valen un registro completo. Los pesos 4 y 5 pagan
              más por registrar, pero el tope diario frena el abuso.
            </Text>
          ) : null}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <NeoButton
            label={busy ? 'Guardando…' : saveLabel}
            variant="yellow"
            disabled={!valid || busy}
            onPress={save}
          />
        </ScrollView>
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  subtitle: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 17, color: COLORS.ink, opacity: 0.75 },
  form: { gap: 12, paddingBottom: 24 },
  label: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  pair: { flexDirection: 'row', gap: 12 },
  helper: {
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.ink,
    opacity: 0.75,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.ink,
    borderRadius: RADII.input,
    padding: 10,
  },
  error: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.danger },
});
