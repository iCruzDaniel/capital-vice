import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import type { TransactionView } from '@core/contracts';

import { AmountText, CreditsText } from '../components/AmountText';
import { CoinBadge } from '../components/icons';
import { NeoButton } from '../components/NeoButton';
import { NeoCard } from '../components/NeoCard';
import { NeoChip } from '../components/NeoChip';
import { Screen } from '../components/Screen';
import { SectionTitle } from '../components/SectionTitle';
import { DevToolsScreen } from '../screens/DevToolsScreen';
import { EconomyHealthScreen } from '../screens/EconomyHealthScreen';
import { EditTransactionScreen } from '../screens/EditTransactionScreen';
import { formatCents } from '../format/formatCents';
import { useEconomy } from '../hooks/economy';
import type { RootTabParamList } from '../navigation/AppNavigator';
import { COLORS, FONTS, RADII, TYPE } from '../theme/tokens';

type Nav = BottomTabNavigationProp<RootTabParamList, 'Inicio'>;

const DEMO = {
  nominal: 14850,
  effective: 17850,
  spendable: 5355,
  debt: 0,
  debtLimit: 1785,
  streak: 12,
};

function MovementRow({ tx, onPress }: { tx: TransactionView; onPress?: () => void }) {
  const isDebt = tx.kind === 'DEBT_PAYMENT';
  const isInitial = tx.kind === 'ADJUST';
  const title = isDebt ? 'Pago de deuda' : isInitial ? 'Saldo inicial' : tx.activityName;
  const subtitle = isDebt
    ? 'Sistema'
    : isInitial
      ? 'Créditos de bienvenida'
      : `${tx.categoryName} · ${tx.qty} registros`;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={onPress ? `Editar ${title}` : undefined}
      accessibilityHint={onPress ? 'Abre la edición dentro de la ventana de 24 h' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.movement, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.movementText}>
        <Text style={styles.movementTitle}>{title}</Text>
        <Text style={styles.movementSubtitle}>{subtitle}</Text>
      </View>
      <AmountText cents={tx.amount} kind={tx.kind} />
      {onPress ? <Text style={styles.chevron}>›</Text> : null}
    </Pressable>
  );
}

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const eco = useEconomy();
  const [healthOpen, setHealthOpen] = useState(false);
  const [devOpen, setDevOpen] = useState(false);
  const [migrationDismissed, setMigrationDismissed] = useState(false);
  const [editing, setEditing] = useState<TransactionView | null>(null);

  const summary = eco.dashboard?.summary;
  const nominal = summary?.nominal ?? DEMO.nominal;
  const effective = summary?.effective ?? DEMO.effective;
  const spendable = summary?.spendableToday ?? DEMO.spendable;
  const debt = summary?.debt ?? DEMO.debt;
  const debtLimit = summary?.debtLimit ?? DEMO.debtLimit;
  const streak = eco.dashboard?.streakDays ?? DEMO.streak;
  const movements = eco.dashboard?.todayTransactions ?? [];
  const health = eco.dashboard?.health;
  const databaseStatus = eco.databaseStatus;

  const greeting = useMemo(() => {
    if (debt > 0) return 'Deberías. El banco lleva la cuenta.';
    const hadAction = eco.dashboard?.todayTransactions.some(
      (tx) => tx.kind === 'EARN' || tx.kind === 'SPEND',
    );
    if (hadAction) {
      return 'Hoy te portaste bien. El banco está sospechosamente orgulloso.';
    }
    return 'El banco abre a las 04:00. Tú decides qué haces con el día.';
  }, [debt, eco.dashboard]);

  return (
    <Screen testID="home-screen">
      <View style={styles.top}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>VICIO{'\n'}CAPITAL</Text>
        </View>
        <View style={styles.topActions}>
          {eco.devTools ? <NeoChip label="DB" onPress={() => setDevOpen(true)} size={11} /> : null}
          <NeoChip label={`Racha ${streak} días`} color={COLORS.green} />
        </View>
      </View>

      <Text style={styles.greeting}>{greeting}</Text>

      {databaseStatus?.state === 'upgraded' && !migrationDismissed ? (
        <NeoCard color={COLORS.green} style={styles.notice}>
          <Text style={styles.noticeTitle}>Datos actualizados</Text>
          <Text style={styles.noticeText}>
            Migramos tu base de la versión {databaseStatus.fromVersion} a la {databaseStatus.toVersion} sin
            perder registros.
          </Text>
          <NeoChip label="Entendido" onPress={() => setMigrationDismissed(true)} size={11} />
        </NeoCard>
      ) : null}

      {databaseStatus?.state === 'newer' ? (
        <NeoCard color={COLORS.pink} style={styles.notice}>
          <Text style={styles.noticeTitle}>Actualiza la app</Text>
          <Text style={styles.noticeText}>
            Tus datos usan la versión {databaseStatus.fromVersion}, más nueva que esta app. Instala una
            versión compatible para no dañarlos.
          </Text>
        </NeoCard>
      ) : null}

      <NeoCard color={COLORS.tint} style={styles.balanceCard}>
        <View style={styles.coin}>
          <CoinBadge size={60} />
        </View>
        <Text style={styles.balanceLabel}>Saldo</Text>
        <CreditsText cents={nominal} size={TYPE.display} />
        <Text style={styles.balanceSubtitle}>
          créditos · valen {formatCents(effective)} con bono de antigüedad
        </Text>
      </NeoCard>

      <View style={styles.grid}>
        <NeoCard style={styles.mini}>
          <Text style={styles.miniLabel}>Gastable hoy (30%)</Text>
          <CreditsText cents={spendable} size={24} />
        </NeoCard>
        <NeoCard style={styles.mini}>
          <Text style={styles.miniLabel}>Deuda (límite {formatCents(debtLimit)})</Text>
          <CreditsText cents={debt} size={24} />
        </NeoCard>
      </View>

      <View style={styles.grid}>
        <View style={styles.gridItem}>
          <NeoButton
            label="Ganar"
            variant="green"
            onPress={() => navigation.navigate('Registrar', { mode: 'EARN' })}
          />
        </View>
        <View style={styles.gridItem}>
          <NeoButton
            label="Gastar"
            variant="pink"
            onPress={() => navigation.navigate('Registrar', { mode: 'SPEND' })}
          />
        </View>
      </View>

      <NeoCard
        color={COLORS.yellow}
        onPress={() => setHealthOpen(true)}
        affordance
        accessibilityLabel="Abrir salud de la economía"
        accessibilityHint="Muestra la comparación entre ganancias, gastos y tendencia"
        style={styles.healthCard}
      >
        <View style={styles.healthText}>
          <Text style={styles.healthTitle}>Salud de la economía</Text>
          <Text style={styles.healthSubtitle}>
            {health
              ? `${formatCents(health.avgEarnedPerDay)} ganados/día · ${formatCents(
                  health.avgModerateSpend,
                )} gastados/día`
              : 'Compara tus últimos días contra el objetivo.'}
          </Text>
        </View>
        <NeoChip
          label={health?.isInflated ? 'INFLACIÓN' : health?.isDeflated ? 'DEFLACIÓN' : 'EN RANGO'}
          color={health?.isInflated ? COLORS.pink : health?.isDeflated ? COLORS.white : COLORS.green}
          active
          size={11}
        />
      </NeoCard>

      <SectionTitle>Movimientos de hoy</SectionTitle>

      <NeoCard style={styles.movements}>
        {movements.length === 0 ? (
          <Text style={styles.empty}>
            Sin movimientos todavía. La racha no se construye mirando la pantalla.
          </Text>
        ) : (
          movements.map((tx) => (
            <MovementRow
              key={tx.id}
              tx={tx}
              onPress={tx.isEditable ? () => setEditing(tx) : undefined}
            />
          ))
        )}
      </NeoCard>

      <Text style={styles.editHint}>
        Toca un movimiento para editarlo o eliminarlo. Solo durante las primeras 24 h.
      </Text>

      {eco.error ? <Text style={styles.error}>{eco.error}</Text> : null}

      <Modal visible={healthOpen} animationType="slide" onRequestClose={() => setHealthOpen(false)}>
        <EconomyHealthScreen health={health} onClose={() => setHealthOpen(false)} />
      </Modal>

      <Modal visible={devOpen} animationType="slide" onRequestClose={() => setDevOpen(false)}>
        <DevToolsScreen onClose={() => setDevOpen(false)} />
      </Modal>

      {editing ? (
        <EditTransactionScreen tx={editing} onClose={() => setEditing(null)} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logo: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.logo,
    transform: [{ rotate: '-3deg' }],
  },
  logoText: {
    fontFamily: FONTS.heading,
    fontSize: 20,
    lineHeight: 19,
    color: COLORS.yellow,
  },
  greeting: { fontFamily: FONTS.body, fontSize: TYPE.body, lineHeight: 20, color: COLORS.ink },
  notice: { gap: 6 },
  noticeTitle: { fontFamily: FONTS.heading, fontSize: 16, color: COLORS.ink },
  noticeText: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 17, color: COLORS.ink },
  healthCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  healthText: { flex: 1, gap: 2 },
  healthTitle: { fontFamily: FONTS.heading, fontSize: 17, color: COLORS.ink },
  healthSubtitle: { fontFamily: FONTS.body, fontSize: 11, lineHeight: 15, color: COLORS.ink, opacity: 0.75 },
  balanceCard: { paddingVertical: 16, paddingHorizontal: 18 },
  coin: { position: 'absolute', right: 14, top: 12 },
  balanceLabel: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.ink },
  balanceSubtitle: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.ink, marginTop: 2 },
  grid: { flexDirection: 'row', gap: 12 },
  gridItem: { flex: 1 },
  mini: { flex: 1, paddingVertical: 12 },
  miniLabel: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.ink, opacity: 0.75 },
  movements: { gap: 10 },
  movement: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  movementText: { flex: 1 },
  movementTitle: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.ink },
  movementSubtitle: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.ink, opacity: 0.7 },
  chevron: { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.ink },
  empty: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.ink, opacity: 0.8 },
  editHint: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.ink, opacity: 0.6 },
  error: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.danger },
});
