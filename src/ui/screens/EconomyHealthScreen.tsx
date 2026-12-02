import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import type { CalibrationResult } from '@core/types';
import { FLOW_RANGES, type FlowRangeKey, type FlowSeries } from '@core/index';

import { CategoryFilter } from '../components/CategoryFilter';
import { FlowChart } from '../components/FlowChart';
import { NeoButton } from '../components/NeoButton';
import { NeoCard } from '../components/NeoCard';
import { NeoChip } from '../components/NeoChip';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { SectionTitle } from '../components/SectionTitle';
import { formatCents } from '../format/formatCents';
import { useEconomy } from '../hooks/economy';
import { COLORS, FONTS, TYPE } from '../theme/tokens';

interface EconomyHealthScreenProps {
  health?: CalibrationResult;
  onClose: () => void;
}

export function EconomyHealthScreen({ health, onClose }: EconomyHealthScreenProps) {
  const eco = useEconomy();
  const [range, setRange] = useState<FlowRangeKey>('6w');
  const [series, setSeries] = useState<FlowSeries | null>(null);
  const [flowError, setFlowError] = useState<string | null>(null);

  useEffect(() => {
    const service = eco.service;
    if (!service) return;
    let active = true;
    setFlowError(null);
    service
      .getFlowSeries(range)
      .then((next) => {
        if (active) setSeries(next);
      })
      .catch(() => {
        if (active) setFlowError('No se pudo cargar la trazabilidad.');
      });
    return () => {
      active = false;
    };
  }, [eco.service, range]);

  const sample = health?.sampleDays ?? 0;
  const earned = health?.avgEarnedPerDay ?? 0;
  const spent = health?.avgModerateSpend ?? 0;

  const earnedChip = health?.isInflated
    ? { label: 'INFLACIÓN', color: COLORS.pink }
    : health?.isDeflated
      ? { label: 'DEFLACIÓN', color: COLORS.yellow }
      : { label: 'EN RANGO', color: COLORS.green };

  return (
    <Screen>
      <ScreenHeader title="Salud de la economía" />
      <Text style={styles.intro}>
        Comparamos tus últimos {sample || 14} días contra el objetivo: un día bueno genera 15–25
        créditos y un gasto moderado cuesta 5–10.
      </Text>

      <NeoCard style={styles.card}>
        <SectionTitle>Trazabilidad</SectionTitle>
        <CategoryFilter
          items={FLOW_RANGES.map((option) => ({ key: option.key, label: option.label }))}
          value={range}
          onChange={(key) => {
            const chosen = FLOW_RANGES.find((option) => option.key === key);
            if (chosen) setRange(chosen.key);
          }}
        />
        {flowError ? <Text style={styles.error}>{flowError}</Text> : null}
        {series ? <FlowChart series={series} /> : null}
        <Text style={styles.trendNote}>
          La tendencia compara el primer tercio del periodo con el último: verde si el neto crece,
          rosa si cae.
        </Text>
      </NeoCard>

      <NeoCard style={styles.card}>
        <Text style={styles.label}>Ganancia media por día</Text>
        <Text style={styles.value}>{formatCents(earned)}</Text>
        <NeoChip label={earnedChip.label} color={earnedChip.color} />
      </NeoCard>

      <NeoCard style={styles.card}>
        <Text style={styles.label}>Gasto moderado típico</Text>
        <Text style={styles.value}>{formatCents(spent)}</Text>
        <NeoChip
          label={health?.spendStatus === 'HIGH' ? 'ALTO' : health?.spendStatus === 'LOW' ? 'BAJO' : 'EN RANGO'}
          color={
            health?.spendStatus === 'HIGH'
              ? COLORS.pink
              : health?.spendStatus === 'LOW'
                ? COLORS.yellow
                : COLORS.green
          }
        />
      </NeoCard>

      <Text style={styles.note}>
        Si la ganancia media supera 25 créditos al día, el sistema se está inflando: sube pesos o
        recorta referencias.
      </Text>


      <NeoButton label="Cerrar" variant="yellow" onPress={onClose} style={styles.close} />
    </Screen>
  );
}

export function EconomyHealthModal(props: EconomyHealthScreenProps) {
  return (
    <Modal visible animationType="slide" onRequestClose={props.onClose}>
      <EconomyHealthScreen {...props} />
    </Modal>
  );
}

const styles = StyleSheet.create({
  intro: { fontFamily: FONTS.body, fontSize: 14, lineHeight: 20, color: COLORS.ink },
  card: { gap: 8 },
  label: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.ink, opacity: 0.8 },
  value: { fontFamily: FONTS.heading, fontSize: 40, color: COLORS.ink },
  note: { fontFamily: FONTS.body, fontSize: 13, lineHeight: 19, color: COLORS.ink, opacity: 0.8 },
  trendNote: { fontFamily: FONTS.body, fontSize: 11, lineHeight: 16, color: COLORS.ink, opacity: 0.6 },
  error: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.danger },
  close: { marginTop: 'auto' },
});
