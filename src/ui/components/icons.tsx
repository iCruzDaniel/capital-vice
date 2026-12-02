import React from 'react';
import { View, type ViewStyle } from 'react-native';

import { BORDER_WIDTH, COLORS } from '../theme/tokens';

interface IconProps {
  size?: number;
  color?: string;
}

const stroke = BORDER_WIDTH.icon;

export function HomeIcon({ size = 24, color = COLORS.ink }: IconProps) {
  const roof = size * 0.62;
  return (
    <View style={{ width: size, height: size, alignItems: 'center' }}>
      <View
        style={{
          width: roof,
          height: roof,
          borderTopWidth: stroke,
          borderLeftWidth: stroke,
          borderColor: color,
          transform: [{ rotate: '45deg' }],
          marginTop: size * 0.12,
        }}
      />
      <View
        style={{
          width: size * 0.7,
          height: size * 0.42,
          borderWidth: stroke,
          borderTopWidth: 0,
          borderColor: color,
          marginTop: -size * 0.14,
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}
      >
        <View style={{ width: size * 0.22, height: size * 0.22, borderWidth: stroke, borderColor: color }} />
      </View>
    </View>
  );
}

export function PlusCircleIcon({ size = 24, color = COLORS.ink }: IconProps) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: stroke,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ position: 'absolute', width: size * 0.55, height: stroke, backgroundColor: color }} />
      <View style={{ position: 'absolute', width: stroke, height: size * 0.55, backgroundColor: color }} />
    </View>
  );
}

export function VaultIcon({ size = 24, color = COLORS.ink }: IconProps) {
  return (
    <View
      style={{
        width: size,
        height: size * 0.86,
        borderRadius: size * 0.18,
        borderWidth: stroke,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: size * 0.42,
          height: size * 0.42,
          borderRadius: (size * 0.42) / 2,
          borderWidth: stroke,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: size * 0.16, height: stroke, backgroundColor: color, transform: [{ rotate: '-45deg' }] }} />
      </View>
    </View>
  );
}

export function ChevronLeftIcon({ size = 22, color = COLORS.ink }: IconProps) {
  const bar: ViewStyle = {
    position: 'absolute',
    width: size * 0.42,
    height: stroke,
    backgroundColor: color,
    borderRadius: stroke,
  };
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <View style={[bar, { transform: [{ rotate: '-45deg' }], top: size * 0.3, left: size * 0.2 }]} />
      <View style={[bar, { transform: [{ rotate: '45deg' }], bottom: size * 0.3, left: size * 0.2 }]} />
    </View>
  );
}

export function CoinBadge({ size = 64 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 4,
        borderColor: COLORS.ink,
        backgroundColor: COLORS.yellow,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: size * 0.58,
          height: size * 0.58,
          borderRadius: size * 0.29,
          borderWidth: 3,
          borderStyle: 'dashed',
          borderColor: COLORS.ink,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: 4, height: size * 0.3, backgroundColor: COLORS.ink, borderRadius: 2 }} />
      </View>
    </View>
  );
}
