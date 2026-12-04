import React from 'react';
import { Text, type TextStyle } from 'react-native';

import type { TxKind } from '@core/types';

import { formatSigned } from '../format/formatCents';
import { COLORS, FONTS } from '../theme/tokens';

interface AmountTextProps {
  cents: number;
  kind: TxKind | 'GAIN' | 'SPEND';
  size?: number;
  style?: TextStyle;
}

export function AmountText({ cents, kind, size = 14, style }: AmountTextProps) {
  const positive = kind === 'EARN' || kind === 'GAIN' || kind === 'ADJUST';
  const color = positive ? COLORS.success : COLORS.danger;
  return (
    <Text style={[{ fontFamily: FONTS.bodyBold, fontSize: size, color }, style]}>
      {formatSigned(cents, kind)}
    </Text>
  );
}

export function CreditsText({
  cents,
  size = 28,
  color = COLORS.ink,
}: {
  cents: number;
  size?: number;
  color?: string;
}) {
  return (
    <Text style={{ fontFamily: FONTS.heading, fontSize: size, color }}>
      {(cents / 100).toFixed(2)}
    </Text>
  );
}
