import React from 'react';
import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';

import { COLORS, FONTS, RADII } from '../theme/tokens';

interface NeoChipProps {
  label: string;
  active?: boolean;
  onPress?: () => void;
  color?: string;
  dashed?: boolean;
  style?: StyleProp<ViewStyle>;
  size?: number;
}

export function NeoChip({ label, active = false, onPress, color, dashed = false, style, size = 13 }: NeoChipProps) {
  const background = active ? color ?? COLORS.ink : color ?? COLORS.white;
  const foreground = active && !color ? COLORS.bg : COLORS.ink;

  const content = (
    <Text style={{ fontFamily: FONTS.bodyBold, fontSize: size, color: foreground }}>{label}</Text>
  );

  if (!onPress) {
    return (
      <Text
        style={[
          {
            fontFamily: FONTS.bodyBold,
            fontSize: size,
            color: foreground,
            backgroundColor: background,
            borderRadius: RADII.chip,
            borderWidth: 2,
            borderColor: COLORS.ink,
            borderStyle: dashed ? 'dashed' : 'solid',
            paddingHorizontal: 12,
            paddingVertical: 6,
            overflow: 'hidden',
          },
          style,
        ]}
      >
        {label}
      </Text>
    );
  }

  return (
    <Pressable
      focusable={false}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: background,
          borderRadius: RADII.chip,
          borderWidth: 2,
          borderColor: COLORS.ink,
          borderStyle: dashed ? 'dashed' : 'solid',
          paddingHorizontal: 12,
          paddingVertical: 6,
          opacity: pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {content}
    </Pressable>
  );
}
