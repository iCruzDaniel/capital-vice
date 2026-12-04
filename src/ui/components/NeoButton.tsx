import React from 'react';
import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';

import { COLORS, FONTS, RADII, SHADOW, TYPE } from '../theme/tokens';

type Variant = 'green' | 'pink' | 'yellow' | 'white';

interface NeoButtonProps {
  label: string;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  onLongPress?: () => void;
  delayLongPress?: number;
  variant?: Variant;
  disabled?: boolean;
  compact?: boolean;
  dashed?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  testID?: string;
}

const background: Record<Variant, string> = {
  green: COLORS.green,
  pink: COLORS.pink,
  yellow: COLORS.yellow,
  white: COLORS.white,
};

export function NeoButton({
  label,
  onPress,
  onPressIn,
  onPressOut,
  onLongPress,
  delayLongPress,
  variant = 'yellow',
  disabled = false,
  compact = false,
  dashed = false,
  style,
  accessibilityHint,
  testID,
}: NeoButtonProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      onLongPress={onLongPress}
      delayLongPress={delayLongPress}
      style={({ pressed }) => [
        {
          minHeight: compact ? 48 : 56,
          borderRadius: RADII.button,
          borderWidth: 3,
          borderColor: COLORS.ink,
          borderStyle: dashed ? 'dashed' : 'solid',
          backgroundColor: disabled ? COLORS.muted : background[variant],
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 16,
          boxShadow: pressed && !disabled
            ? `${SHADOW.pressed}px ${SHADOW.pressed}px 0 ${COLORS.ink}`
            : `${SHADOW.button}px ${SHADOW.button}px 0 ${COLORS.ink}`,
          transform: [
            { translateX: pressed && !disabled ? 4 : 0 },
            { translateY: pressed && !disabled ? 4 : 0 },
          ],
        },
        style,
      ]}
    >
      <Text
        style={{
          fontFamily: FONTS.heading,
          fontSize: compact ? 15 : TYPE.button,
          color: COLORS.ink,
        }}
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
      >
        {label}
      </Text>
    </Pressable>
  );
}
