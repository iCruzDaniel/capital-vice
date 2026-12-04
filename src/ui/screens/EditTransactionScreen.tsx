import React, { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import type { TransactionView } from '@core/contracts';

import { AmountText } from '../components/AmountText';
import { NeoButton } from '../components/NeoButton';
import { NeoCard } from '../components/NeoCard';
import { NeoChip } from '../components/NeoChip';
import { NeoInput } from '../components/NeoInput';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { ToastHost, useToast } from '../components/Toast';
import { useEconomy } from '../hooks/economy';
import { COLORS, FONTS, TYPE } from '../theme/tokens';

const EDIT_WINDOW_MS = 24 * 60 * 60 * 1000;

interface EditTransactionScreenProps {
  tx: TransactionView;
  onClose: () => void;
}

export function EditTransactionScreen({ tx, onClose }: EditTransactionScreenProps) {
  const eco = useEconomy();
  const { showToast } = useToast();
  const [qty, setQty] = useState(String(tx.qty));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const qtyValue = Number(qty.replace(',', '.'));
  const validQty = Number.isFinite(qtyValue) && qtyValue > 0;
  const remainingHours = Math.max(0, Math.ceil((tx.timestamp + EDIT_WINDOW_MS - Date.now()) / 3_600_000));

  const save = async () => {
    if (!validQty) return;
    setBusy(true);
    try {
      await eco.editTransaction(tx.id, { qty: qtyValue });
      showToast({
        message: `Registro de «${tx.activityName || 'deuda'}» actualizado.`,
        tone: 'success',
      });
      onClose();
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'No se pudo editar.',
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setBusy(true);
    try {
      await eco.deleteTransaction(tx.id);
      showToast({ message: 'Registro eliminado.', tone: 'success' });
      onClose();
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'No se pudo eliminar.',
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <Screen>
        <ScreenHeader
          title="Editar registro"
          action={<NeoChip label="Cerrar" onPress={onClose} size={12} />}
        />

        <NeoCard style={styles.card}>
          <Text style={styles.title}>{tx.activityName || 'Pago de deuda'}</Text>
          <Text style={styles.subtitle}>
            {tx.categoryName} · {tx.logicalDay}
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>Importe actual</Text>
            <AmountText cents={tx.amount} kind={tx.kind} />
          </View>
          <NeoChip label={`Editable ${remainingHours} h más`} size={12} />
        </NeoCard>

        <NeoInput
          label="Cantidad registrada"
          value={qty}
          onChangeText={setQty}
          keyboardType="decimal-pad"
          maxLength={6}
        />

        <Text style={styles.helper}>
          Editar recalcula lotes, racha y deuda de forma atómica. Pasadas las 24 h el registro queda
          congelado: el historial es inmutable.
        </Text>

        <NeoButton
          label={busy ? 'Guardando…' : 'Guardar cambios'}
          variant="yellow"
          disabled={!validQty || busy}
          onPress={save}
        />
        <NeoButton
          label={confirmDelete ? 'Confirmar eliminación' : 'Eliminar registro'}
          variant="pink"
          disabled={busy}
          onPress={remove}
        />
      </Screen>
      <ToastHost />
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: { gap: 6 },
  title: { fontFamily: FONTS.bodyBold, fontSize: 16, color: COLORS.ink },
  subtitle: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.ink, opacity: 0.7 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.ink },
  helper: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 18, color: COLORS.ink, opacity: 0.75 },
});
