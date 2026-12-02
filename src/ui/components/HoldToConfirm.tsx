import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, FONTS, RADII, SHADOW } from '../theme/tokens';

const HOLD_MS = 2400;

type Tone = 'yellow' | 'green' | 'pink';

const FILL: Record<Tone, string> = {
  yellow: COLORS.yellow,
  green: COLORS.green,
  pink: COLORS.pink,
};

interface HoldToConfirmProps {
  label: string;
  sublabel?: string;
  tone?: Tone;
  disabled?: boolean;
  onComplete: () => void;
}

/**
 * The button itself is the progress bar: holding fills it from left to right,
 * releasing early drains it back.
 */
export function HoldToConfirm({
  label,
  sublabel,
  tone = 'yellow',
  disabled = false,
  onComplete,
}: HoldToConfirmProps) {
  const progress = useRef(new Animated.Value(0)).current;
  const [holding, setHolding] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const reset = useCallback(() => {
    progress.stopAnimation();
    Animated.timing(progress, {
      toValue: 0,
      duration: reduceMotion ? 0 : 180,
      useNativeDriver: false,
    }).start();
  }, [progress, reduceMotion]);

  const start = useCallback(() => {
    if (disabled) return;
    setHolding(true);
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: HOLD_MS,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (!finished) return;
      setHolding(false);
      progress.setValue(0);
      onComplete();
    });
  }, [disabled, onComplete, progress]);

  const stop = useCallback(() => {
    if (!holding) return;
    setHolding(false);
    reset();
  }, [holding, reset]);

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Mantén pulsado para confirmar: ${label}`}
      accessibilityHint="Mantén pulsado 2,4 segundos para registrar"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={start}
      onPressOut={stop}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: disabled ? COLORS.muted : COLORS.white },
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.fill, { width, backgroundColor: FILL[tone] }]}
      />
      <View pointerEvents="none" style={styles.content}>
        <Text style={styles.label} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {label}
        </Text>
        <Text style={styles.sublabel} numberOfLines={1} maxFontSizeMultiplier={1.1}>
          {sublabel ?? 'Mantén pulsado 2,4 s para registrar'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 64,
    flexShrink: 0,
    borderWidth: 3,
    borderColor: COLORS.ink,
    borderRadius: RADII.button,
    overflow: 'hidden',
    justifyContent: 'center',
    boxShadow: `${SHADOW.button}px ${SHADOW.button}px 0 ${COLORS.ink}`,
  },
  pressed: {
    boxShadow: `${SHADOW.pressed}px ${SHADOW.pressed}px 0 ${COLORS.ink}`,
    transform: [{ translateY: 4 }],
  },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  content: { paddingHorizontal: 14, alignItems: 'center', gap: 1 },
  label: { fontFamily: FONTS.heading, fontSize: 16, color: COLORS.ink },
  sublabel: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.ink, opacity: 0.75 },
});
