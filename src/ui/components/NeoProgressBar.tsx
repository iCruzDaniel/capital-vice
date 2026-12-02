import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { COLORS } from '../theme/tokens';

interface NeoProgressBarProps {
  ratio: number;
  color?: string;
  style?: ViewStyle;
}

export function NeoProgressBar({ ratio, color = COLORS.green, style }: NeoProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  return (
    <View style={[styles.track, style]}>
      <View style={[styles.fill, { width: `${clamped * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 14,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },
  fill: { height: '100%' },
});
