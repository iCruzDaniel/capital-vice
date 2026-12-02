import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { LotView } from '@core/contracts';

import { CreditsText } from '../components/AmountText';
import { NeoCard } from '../components/NeoCard';
import { NeoChip } from '../components/NeoChip';
import { NeoProgressBar } from '../components/NeoProgressBar';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { SectionTitle } from '../components/SectionTitle';
import { formatCents, formatMultiplier } from '../format/formatCents';
import { useEconomy } from '../hooks/economy';
import { COLORS, FONTS, TYPE } from '../theme/tokens';

function LotCard({ lot }: { lot: LotView }) {
  const hasNext = lot.nextTierDays !== null && lot.nextTierMultiplier !== null;
  const ratio = hasNext && lot.nextTierDays ? lot.ageDays / lot.nextTierDays : 1;
  const remaining = hasNext && lot.nextTierDays ? Math.max(0, lot.nextTierDays - lot.ageDays) : 0;

  return (
    <NeoCard style={styles.lot}>
      <View style={styles.lotHeader}>
        <View style={styles.lotText}>
          <Text style={styles.lotTitle}>{lot.categoryName}</Text>
          <Text style={styles.lotSubtitle}>
            {lot.ageDays} días de antigüedad · {formatCents(lot.remainingAmount)} de{' '}
            {formatCents(lot.initialAmount)} créditos
          </Text>
        </View>
        <NeoChip label={formatMultiplier(lot.multiplier)} color={COLORS.green} active />
      </View>
      <View style={styles.lotValue}>
        <Text style={styles.valueLabel}>Vale hoy</Text>
        <CreditsText cents={lot.effectiveValue} size={TYPE.mini} />
      </View>
      <NeoProgressBar ratio={ratio} />
      <Text style={styles.tierText}>
        {hasNext
          ? `Faltan ${remaining} días para ${formatMultiplier(lot.nextTierMultiplier as number)}`
          : 'Bono máximo por ahora: +0.5 % cada semana, hasta ×2.00.'}
      </Text>
    </NeoCard>
  );
}

export function VaultScreen() {
  const eco = useEconomy();
  const lots = eco.dashboard?.vaultLots ?? [];
  const summary = eco.dashboard?.summary;

  const nominal = summary?.nominal ?? 0;
  const effective = summary?.effective ?? 0;
  const bonus = effective - nominal;

  return (
    <Screen testID="vault-screen">
      <ScreenHeader
        title="La Bóveda"
        action={<NeoChip label={`Alza máxima ${formatMultiplier(2)}`} size={12} />}
      />

      <NeoCard style={styles.total} color={COLORS.tint}>
        <Text style={styles.totalLabel}>Valor efectivo</Text>
        <CreditsText cents={effective} size={TYPE.display} />
        <Text style={styles.totalSubtitle}>
          {formatCents(nominal)} créditos nominales · {bonus >= 0 ? '+' : '−'}
          {formatCents(Math.abs(bonus))} de bono por antigüedad
        </Text>
      </NeoCard>

      <SectionTitle>Tus lotes</SectionTitle>
      <View style={styles.list}>
        {lots.length === 0 ? (
          <Text style={styles.empty}>
            La bóveda está vacía. Gana créditos y envejécelos: cada tramo los vuelve más valiosos.
          </Text>
        ) : (
          lots.map((lot) => <LotCard key={lot.id} lot={lot} />)
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  total: { paddingVertical: 14 },
  totalLabel: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.ink },
  totalSubtitle: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.ink, marginTop: 2 },
  list: { gap: 12, paddingBottom: 8 },
  lot: { gap: 8 },
  lotHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  lotText: { flex: 1 },
  lotTitle: { fontFamily: FONTS.bodyBold, fontSize: 16, color: COLORS.ink },
  lotSubtitle: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.ink, opacity: 0.75 },
  lotValue: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  valueLabel: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.ink, opacity: 0.75 },
  tierText: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.ink, opacity: 0.7 },
  empty: { fontFamily: FONTS.body, fontSize: 13, lineHeight: 19, color: COLORS.ink, opacity: 0.8 },
});
