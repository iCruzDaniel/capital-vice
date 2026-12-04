import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { DatabaseStats } from '@data/db/devTools';

import { NeoButton } from '../components/NeoButton';
import { NeoCard } from '../components/NeoCard';
import { NeoChip } from '../components/NeoChip';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { ToastHost, useToast } from '../components/Toast';
import { formatCents } from '../format/formatCents';
import { useEconomy } from '../hooks/economy';
import { COLORS, FONTS } from '../theme/tokens';

interface DevToolsScreenProps {
  onClose: () => void;
}

type Action = 'fillDemo' | 'empty' | 'reset';

const ACTION_LABEL: Record<Action, string> = {
  fillDemo: 'Llenar con demo',
  empty: 'Vaciar todo',
  reset: 'Restablecer base',
};

const ACTION_SUCCESS: Record<Action, string> = {
  fillDemo: 'Base llenada con datos demo.',
  empty: 'Datos de prueba vaciados.',
  reset: 'Base restablecida.',
};

export function DevToolsScreen({ onClose }: DevToolsScreenProps) {
  const eco = useEconomy();
  const { showToast } = useToast();
  const devTools = eco.devTools;
  const [stats, setStats] = useState<DatabaseStats | null>(null);
  const [busy, setBusy] = useState(false);

  const loadStats = useCallback(async () => {
    if (!devTools) return;
    setStats(await devTools.stats());
  }, [devTools]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const run = async (action: Action) => {
    if (!devTools || busy) return;
    setBusy(true);
    try {
      await devTools[action]();
      await eco.refresh();
      await loadStats();
      showToast({ message: ACTION_SUCCESS[action], tone: 'success' });
    } catch (cause) {
      showToast({
        message: cause instanceof Error ? cause.message : 'La operación falló.',
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Screen>
        <ScreenHeader
          title="Herramientas de BD"
          subtitle="Solo disponible en desarrollo."
          action={<NeoChip label="Cerrar" onPress={onClose} size={12} />}
        />

        {stats ? (
          <NeoCard style={styles.statsCard}>
            <Text style={styles.sectionTitle}>Estado actual</Text>
            <View style={styles.statsGrid}>
              <Stat label="Categorías" value={stats.categories} />
              <Stat label="Hábitos" value={stats.activities} />
              <Stat label="Movimientos" value={stats.transactions} />
              <Stat label="Lotes" value={stats.lots} />
              <Stat label="Deuda" value={formatCents(stats.debt)} />
            </View>
          </NeoCard>
        ) : (
          <Text style={styles.note}>Cargando estadísticas…</Text>
        )}

        <Text style={styles.note}>
          «Vaciar» borra hábitos, movimientos y lotes, pero deja la base para seguir probando.
          «Restablecer base» deja solo configuración y categorías base.
        </Text>

        <View style={styles.actions}>
          <NeoButton
            label={ACTION_LABEL.fillDemo}
            variant="green"
            disabled={busy}
            onPress={() => run('fillDemo')}
          />
          <NeoButton
            label={ACTION_LABEL.empty}
            variant="pink"
            disabled={busy}
            onPress={() => run('empty')}
          />
          <NeoButton
            label={ACTION_LABEL.reset}
            variant="yellow"
            disabled={busy}
            onPress={() => run('reset')}
          />
        </View>

        {eco.databaseStatus ? (
          <Text style={styles.note}>
            Versión de datos: {eco.databaseStatus.fromVersion} → {eco.databaseStatus.toVersion} (
            {eco.databaseStatus.state}).
          </Text>
        ) : null}
      </Screen>
      <ToastHost />
    </>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statsCard: { gap: 10 },
  sectionTitle: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.ink },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: {
    minWidth: '30%',
    flexGrow: 1,
    borderWidth: 2,
    borderColor: COLORS.ink,
    borderRadius: 12,
    padding: 8,
    backgroundColor: COLORS.bg,
  },
  statLabel: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.ink, opacity: 0.7 },
  statValue: { fontFamily: FONTS.heading, fontSize: 20, color: COLORS.ink },
  actions: { gap: 10 },
  note: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 18, color: COLORS.ink, opacity: 0.75 },
});
