import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { FlowSeries, FlowTrend } from '@core/index';

import { formatCents } from '../format/formatCents';
import { COLORS, FONTS } from '../theme/tokens';
import { NeoChip } from './NeoChip';

const FLOW_HEIGHT = 38;
const NET_HEIGHT = 10;

const TREND: Record<FlowTrend, { label: string; color: string }> = {
  UP: { label: 'MEJORA', color: COLORS.green },
  DOWN: { label: 'EMPEORA', color: COLORS.pink },
  FLAT: { label: 'ESTABLE', color: COLORS.yellow },
};

function flowHeight(value: number, scale: number): number {
  if (value <= 0) return 0;
  return Math.max(2, Math.round((value / scale) * FLOW_HEIGHT));
}

function netHeight(value: number, scale: number): number {
  if (value === 0) return 0;
  return Math.max(2, Math.round((Math.abs(value) / scale) * NET_HEIGHT));
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

/** Small mirrored bar chart: gains up, spends down, and the net in ink below. */
export function FlowChart({ series }: { series: FlowSeries }) {
  const maxFlow = Math.max(1, ...series.points.map((point) => Math.max(point.earned, point.spent)));
  const maxNet = Math.max(1, ...series.points.map((point) => Math.abs(point.net)));
  const trend = TREND[series.trend];
  const sign = series.net >= 0 ? '+' : '−';
  const empty = series.totalEarned === 0 && series.totalSpent === 0;

  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityLabel={`Neto del periodo ${sign}${formatCents(Math.abs(series.net))}. Tendencia ${trend.label}. Ganancias ${formatCents(series.totalEarned)}, gastos ${formatCents(series.totalSpent)}.`}
    >
      <View style={styles.summary}>
        <View style={styles.summaryText}>
          <Text style={styles.caption}>Neto del periodo</Text>
          <Text style={styles.value}>
            {sign}
            {formatCents(Math.abs(series.net))}
          </Text>
        </View>
        <NeoChip label={trend.label} color={trend.color} size={11} />
      </View>

      <View style={styles.legend}>
        <Legend color={COLORS.green} label="ganancias" />
        <Legend color={COLORS.pink} label="gastos" />
        <Legend color={COLORS.ink} label="neto" />
      </View>

      {empty ? (
        <Text style={styles.empty}>Sin movimientos en este periodo.</Text>
      ) : (
        <>
          <View style={styles.chart}>
            <View style={styles.flowRow}>
              {series.points.map((point) => (
                <View key={`earned-${point.day}`} style={[styles.slot, styles.slotUp]}>
                  <View
                    style={[
                      styles.flowBar,
                      { height: flowHeight(point.earned, maxFlow), backgroundColor: COLORS.green },
                    ]}
                  />
                </View>
              ))}
            </View>
            <View style={styles.axis} />
            <View style={styles.flowRow}>
              {series.points.map((point) => (
                <View key={`spent-${point.day}`} style={[styles.slot, styles.slotDown]}>
                  <View
                    style={[
                      styles.flowBar,
                      { height: flowHeight(point.spent, maxFlow), backgroundColor: COLORS.pink },
                    ]}
                  />
                </View>
              ))}
            </View>
          </View>

          <View style={styles.netChart}>
            <View style={styles.netRow}>
              {series.points.map((point) => (
                <View key={`net-up-${point.day}`} style={[styles.slot, styles.slotUp]}>
                  <View
                    style={[
                      styles.netBar,
                      { height: point.net > 0 ? netHeight(point.net, maxNet) : 0 },
                    ]}
                  />
                </View>
              ))}
            </View>
            <View style={styles.netAxis} />
            <View style={styles.netRow}>
              {series.points.map((point) => (
                <View key={`net-down-${point.day}`} style={[styles.slot, styles.slotDown]}>
                  <View
                    style={[
                      styles.netBar,
                      { height: point.net < 0 ? netHeight(point.net, maxNet) : 0 },
                    ]}
                  />
                </View>
              ))}
            </View>
          </View>
        </>
      )}

      {series.points.length > 0 ? (
        <View style={styles.rangeRow}>
          <Text style={styles.rangeLabel}>{series.points[0].label}</Text>
          <Text style={styles.rangeLabel}>hoy</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  summaryText: { flex: 1 },
  caption: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.ink, opacity: 0.75 },
  value: { fontFamily: FONTS.heading, fontSize: 28, color: COLORS.ink },
  legend: { flexDirection: 'row', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 9, height: 9, borderRadius: 2, borderWidth: 1.5, borderColor: COLORS.ink },
  legendLabel: { fontFamily: FONTS.body, fontSize: 10, color: COLORS.ink, opacity: 0.7 },
  chart: { gap: 0 },
  flowRow: { flexDirection: 'row', gap: 1, height: FLOW_HEIGHT },
  slot: { flex: 1, alignItems: 'center' },
  slotUp: { justifyContent: 'flex-end' },
  slotDown: { justifyContent: 'flex-start' },
  flowBar: { width: '58%', borderRadius: 2 },
  axis: { height: 2, borderRadius: 1, backgroundColor: COLORS.ink },
  netChart: { marginTop: 2 },
  netRow: { flexDirection: 'row', gap: 1, height: NET_HEIGHT },
  netBar: { width: '42%', borderRadius: 1, backgroundColor: COLORS.ink },
  netAxis: { height: 1, backgroundColor: COLORS.ink, opacity: 0.55 },
  rangeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  rangeLabel: { fontFamily: FONTS.body, fontSize: 10, color: COLORS.ink, opacity: 0.6 },
  empty: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 17, color: COLORS.ink, opacity: 0.7 },
});
