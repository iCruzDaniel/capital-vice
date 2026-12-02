import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type AccessibilityState,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { neoSurface } from '../theme/neo';
import { COLORS, FONTS, SHADOW } from '../theme/tokens';

interface NeoCardProps {
  children: React.ReactNode;
  color?: string;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  /** Turns the card into a tappable surface with its own "sink" feedback. */
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityState?: AccessibilityState;
  /** Shows a trailing chevron so a tappable card reads as navigation. */
  affordance?: boolean;
}

export function NeoCard({
  children,
  color = COLORS.white,
  style,
  padded = true,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  affordance = false,
}: NeoCardProps) {
  const surface = [neoSurface, { backgroundColor: color }, padded && styles.padded, style];

  if (!onPress) {
    return <View style={surface}>{children}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={accessibilityState}
      onPress={onPress}
      style={({ pressed }) => [
        surface,
        pressed && { boxShadow: `${SHADOW.small}px ${SHADOW.small}px 0 ${COLORS.ink}`, transform: [{ translateY: 2 }] },
      ]}
    >
      {children}
      {affordance ? <Text style={styles.chevron}>›</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: 14, paddingVertical: 12 },
  chevron: { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.ink, marginLeft: 4 },
});
