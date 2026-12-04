import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { ActivityPatch, NewActivityInput } from '@core/contracts';
import type { ActivityKind, Unit, Weight } from '@core/types';

import { FieldLabel } from '../components/FieldLabel';
import { KindToggle, type KindOption } from '../components/KindToggle';
import { NeoButton } from '../components/NeoButton';
import { NeoCard } from '../components/NeoCard';
import { NeoChip } from '../components/NeoChip';
import { NeoInput } from '../components/NeoInput';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { ToastHost, useToast } from '../components/Toast';
import { WeightPicker } from '../components/WeightPicker';
import { useEconomy } from '../hooks/economy';
import { COLORS, FONTS, RADII } from '../theme/tokens';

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

const CATEGORY_COLORS = [
  { name: 'Verde', value: COLORS.green },
  { name: 'Amarillo', value: COLORS.yellow },
  { name: 'Rosa', value: COLORS.pink },
  { name: 'Azul', value: '#7CC6FF' },
  { name: 'Lila', value: '#B79CFF' },
  { name: 'Naranja', value: '#FF9F5C' },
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
  const { showToast } = useToast();
  const activities = eco.dashboard?.activities ?? [];
  const categories = eco.dashboard?.categories ?? [];
  const activity = activityId ? activities.find((item) => item.id === activityId) ?? null : null;

  const weightOnly = mode === 'editWeight';
  const editing = mode !== 'create';

  const [kind, setKind] = React.useState<ActivityKind>(activity?.kind ?? defaultKind);
  const [name, setName] = React.useState(activity?.name ?? '');
  const [categoryIds, setCategoryIds] = React.useState<string[]>(activity?.categoryIds ?? []);
  const [weight, setWeight] = React.useState<Weight>(activity?.weight ?? 3);
  const [unit, setUnit] = React.useState<Unit>(activity?.unit ?? 'MIN');
  const [refAmount, setRefAmount] = React.useState(String(activity?.refAmount ?? 30));
  const [dailyFullCount, setDailyFullCount] = React.useState(String(activity?.dailyFullCount ?? 2));
  const [weeklyTarget, setWeeklyTarget] = React.useState(
    activity?.weeklyTarget === null || activity?.weeklyTarget === undefined ? '' : String(activity.weeklyTarget),
  );
  const [busy, setBusy] = React.useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = React.useState(false);
  const [newCategoryName, setNewCategoryName] = React.useState('');
  const [newCategoryColor, setNewCategoryColor] = React.useState<string>(CATEGORY_COLORS[0].value);
  const [categoryBusy, setCategoryBusy] = React.useState(false);
  const categoryNameInput = React.useRef<React.ComponentRef<typeof TextInput>>(null);

  const selectedCategoryIds =
    categoryIds.length > 0 ? categoryIds : categories[0] ? [categories[0].id] : [];

  const toggleCategory = (id: string) => {
    setCategoryIds((current) => {
      const active = current.length > 0 ? current : selectedCategoryIds;
      if (active.includes(id)) {
        return active.length === 1 ? active : active.filter((value) => value !== id);
      }
      return [...active, id];
    });
  };

  React.useEffect(() => {
    if (!categoryModalOpen) return;
    const timer = setTimeout(() => categoryNameInput.current?.focus(), 180);
    return () => clearTimeout(timer);
  }, [categoryModalOpen]);

  const openCategoryModal = () => {
    setNewCategoryName('');
    setNewCategoryColor(CATEGORY_COLORS[0].value);
    setCategoryModalOpen(true);
  };

  const closeCategoryModal = () => {
    if (!categoryBusy) setCategoryModalOpen(false);
  };

  const createCategory = async () => {
    const categoryName = newCategoryName.trim();
    if (categoryName.length < 2) {
      showToast({ message: 'Escribe al menos 2 letras para la categoría.', tone: 'error' });
      return;
    }
    setCategoryBusy(true);
    try {
      const created = await eco.createCategory({ name: categoryName, color: newCategoryColor });
      setCategoryIds((current) => {
        const active = current.length > 0 ? current : selectedCategoryIds;
        return [...active, created.id];
      });
      setCategoryModalOpen(false);
      showToast({ message: `Categoría «${created.name}» creada.`, tone: 'success' });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'No se pudo crear la categoría.',
        tone: 'error',
      });
    } finally {
      setCategoryBusy(false);
    }
  };

  const refValue = Math.round(Number(refAmount.replace(',', '.')));
  const fullValue = Math.round(Number(dailyFullCount.replace(',', '.')));
  const weeklyValue = weeklyTarget.trim() === '' ? null : Math.round(Number(weeklyTarget));
  const weeklyValid =
    weeklyValue === null ||
    (Number.isFinite(weeklyValue) &&
      (weeklyValue > 0 || (kind === 'SPEND' && weeklyValue === 0)));
  const fieldsValid =
    name.trim().length >= 2 &&
    selectedCategoryIds.length > 0 &&
    Number.isFinite(refValue) &&
    refValue > 0 &&
    Number.isFinite(fullValue) &&
    fullValue > 0 &&
    weeklyValid;
  const valid = weightOnly ? Boolean(activity) : fieldsValid;

  const save = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      let message = 'Cambios guardados.';
      if (mode === 'create' && selectedCategoryIds.length > 0) {
        const input: NewActivityInput = {
          categoryIds: selectedCategoryIds,
          kind,
          name: name.trim(),
          weight,
          unit,
          refAmount: refValue,
          dailyFullCount: fullValue,
          weeklyTarget: weeklyValue,
        };
        await eco.createActivity(input);
        message = `Hábito «${input.name}» creado.`;
      } else if (mode === 'editWeight' && activityId) {
        await eco.changeWeight(activityId, weight);
        message = `Peso de «${activity?.name ?? name.trim()}» actualizado.`;
      } else if (mode === 'editAll' && activityId && activity) {
        if (weight !== activity.weight) {
          await eco.changeWeight(activityId, weight);
        }
        const patch: ActivityPatch = {
          name: name.trim(),
          categoryIds: selectedCategoryIds,
          unit,
          refAmount: refValue,
          dailyFullCount: fullValue,
          weeklyTarget: weeklyValue,
        };
        await eco.updateActivity(activityId, patch);
        message = `Cambios guardados en «${patch.name}».`;
      }
      showToast({ message, tone: 'success' });
      onSaved();
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'No se pudo guardar el hábito.',
        tone: 'error',
      });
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
          <FieldLabel
            label="Tipo"
            info="Beneficio suma créditos al registrar; Vicio los descuenta. El tipo queda fijo al editar."
          />
          <KindToggle
            options={KIND_OPTIONS}
            value={kind}
            onChange={setKind}
            disabled={editing}
          />

          <NeoInput
            label="Nombre"
            info="Nombre corto que verás en Inicio, Registrar y la Bóveda."
            value={name}
            onChangeText={setName}
            placeholder="Correr"
            maxLength={40}
            editable={!weightOnly}
          />

          <FieldLabel
            label="Categorías"
            info="Puedes elegir varias. La primera es la principal y decide el lote de la Bóveda; las demás sirven para filtrar."
          />
          <View style={styles.categoryRow}>
            <ScrollView
              horizontal
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              style={styles.categoryScroll}
              contentContainerStyle={styles.categoryChips}
            >
              {categories.map((category) => (
                <NeoChip
                  key={category.id}
                  label={category.name}
                  active={selectedCategoryIds.includes(category.id)}
                  onPress={weightOnly ? undefined : () => toggleCategory(category.id)}
                />
              ))}
            </ScrollView>
            {!weightOnly ? (
              <NeoChip
                label="+ Nueva"
                dashed
                onPress={openCategoryModal}
                style={styles.addCategory}
              />
            ) : null}
          </View>
          {!weightOnly ? (
            <Text style={styles.categoryHint}>Puedes elegir varias; la primera manda en la Bóveda.</Text>
          ) : null}

          <FieldLabel
            label="Peso"
            info="De 1 a 5. Un peso mayor paga más por registro, pero también encarece los vicios. Solo se cambia una vez al mes."
          />
          <WeightPicker value={weight} onChange={setWeight} />
          {weightOnly ? (
            <Text style={styles.helper}>
              Un cambio por mes como máximo. Solo afecta registros futuros.
            </Text>
          ) : null}

          <FieldLabel
            label="Unidad"
            info="Cómo mides el hábito: minutos, repeticiones, veces o unidades libres."
          />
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
              info="En un beneficio, cuántas unidades completan un registro: 30 min de carrera = 1×; 60 min = 2×. En un vicio, cuántas unidades cuentan como un registro de gasto: 1 partida = 1×; 2 partidas = 2×."
              value={refAmount}
              onChangeText={setRefAmount}
              keyboardType="number-pad"
              maxLength={4}
              editable={!weightOnly}
              containerStyle={styles.pairItem}
            />
            <NeoInput
              label="Completos/día"
              info="En un beneficio, cuántos registros pagan completo antes de bajar (por defecto 2); el siguiente paga 50 % y los demás 0. En un vicio no cambia el costo: cada repetición sube la reincidencia de los últimos 7 días."
              value={dailyFullCount}
              onChangeText={setDailyFullCount}
              keyboardType="number-pad"
              maxLength={2}
              editable={!weightOnly}
              containerStyle={styles.pairItem}
            />
          </View>

          <NeoInput
            label="Meta semanal (opcional)"
            info="En un beneficio, cuántos registros quieres completar por semana. En un vicio puedes poner 0 para proponerte no registrarlo; es una guía y no bloquea registrar."
            value={weeklyTarget}
            onChangeText={setWeeklyTarget}
            keyboardType="number-pad"
            maxLength={2}
            placeholder={kind === 'SPEND' ? '0' : '4'}
            editable={!weightOnly}
          />
          {!weightOnly && kind === 'EARN' && weeklyValue === 0 ? (
            <Text style={styles.fieldError}>
              En un beneficio, la meta semanal debe ser al menos 1. Usa 0 solo en un vicio.
            </Text>
          ) : null}

          {!weightOnly ? (
            <Text style={styles.helper}>
              La referencia define cuántas unidades forman un registro completo. En beneficios,
              completos/día frena el pago extra; en vicios, la reincidencia de 7 días sube el costo.
              Los pesos 4 y 5 pagan o cuestan más.
            </Text>
          ) : null}

          <NeoButton
            label={busy ? 'Guardando…' : saveLabel}
            variant="yellow"
            disabled={!valid || busy}
            onPress={save}
          />
        </ScrollView>
      </Screen>
      <ToastHost />
      <Modal
        visible={categoryModalOpen}
        transparent
        animationType="fade"
        onRequestClose={closeCategoryModal}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.modalScrollView}
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <NeoCard style={styles.modalCard}>
              <Text style={styles.modalTitle}>Nueva categoría</Text>
              <Text style={styles.modalSubtitle}>
                Un nombre y un color. Quedará disponible en todos tus hábitos.
              </Text>
              <NeoInput
                label="Nombre"
                info="Nombre visible en filtros y tarjetas. Debe tener al menos 2 letras."
                inputRef={categoryNameInput}
                value={newCategoryName}
                onChangeText={setNewCategoryName}
                placeholder="Estudio"
                maxLength={30}
              />
              <FieldLabel
                label="Color"
                info="Solo ayuda a distinguir la categoría. No cambia el saldo ni las recompensas."
              />
              <View style={styles.swatches}>
                {CATEGORY_COLORS.map((color) => (
                  <Pressable
                    key={color.value}
                    accessibilityRole="radio"
                    accessibilityLabel={`Color ${color.name}`}
                    accessibilityState={{ selected: newCategoryColor === color.value }}
                    onPress={() => setNewCategoryColor(color.value)}
                    style={[
                      styles.swatch,
                      { backgroundColor: color.value },
                      newCategoryColor === color.value && styles.swatchSelected,
                    ]}
                  >
                    {newCategoryColor === color.value ? (
                      <Text style={styles.swatchCheck}>✓</Text>
                    ) : null}
                  </Pressable>
                ))}
              </View>
              <View style={styles.modalActions}>
                <NeoButton
                  label="Cancelar"
                  variant="white"
                  compact
                  disabled={categoryBusy}
                  onPress={closeCategoryModal}
                  style={styles.modalButton}
                />
                <NeoButton
                  label={categoryBusy ? 'Creando…' : 'Crear categoría'}
                  variant="yellow"
                  compact
                  disabled={categoryBusy || newCategoryName.trim().length < 2}
                  onPress={createCategory}
                  style={styles.modalButton}
                />
              </View>
            </NeoCard>
          </ScrollView>
          <ToastHost />
        </KeyboardAvoidingView>
      </Modal>
    </Modal>
  );
}

const styles = StyleSheet.create({
  subtitle: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 17, color: COLORS.ink, opacity: 0.75 },
  form: { gap: 12, paddingBottom: 24 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  categoryRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryScroll: { flex: 1 },
  categoryChips: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 2 },
  addCategory: { flexShrink: 0 },
  pair: { flexDirection: 'row', gap: 12 },
  pairItem: { flex: 1 },
  categoryHint: {
    fontFamily: FONTS.body,
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.ink,
    opacity: 0.65,
  },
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
  fieldError: {
    fontFamily: FONTS.body,
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.pink,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 16, 51, 0.55)',
  },
  modalScrollView: { flex: 1 },
  modalScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: 12 },
  modalTitle: { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.ink },
  modalSubtitle: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 17, color: COLORS.ink, opacity: 0.72 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: {
    width: 38,
    height: 38,
    borderRadius: RADII.chip,
    borderWidth: 3,
    borderColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchSelected: { borderWidth: 6 },
  swatchCheck: { fontFamily: FONTS.bodyBold, fontSize: 16, color: COLORS.ink },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 2 },
  modalButton: { flex: 1 },
});
