import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, FONTS, RADII, SHADOW } from '../theme/tokens';

export interface KindOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
  /** Color de la opción activa: verde para beneficio, rosa para vicio. */
  color?: string;
}

interface KindToggleProps<T extends string> {
  options: KindOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}

type WipeDirection = 'forward' | 'backward';

/**
 * Two-state selector whose active color is a wipe overlay. The leaving option
 * drains to white and only then the entering one fills with its own color.
 * Direction follows the switch: left → right when moving right, right → left
 * when moving back.
 */
export function KindToggle<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
}: KindToggleProps<T>) {
  const fills = useRef(
    options.map((option) => new Animated.Value(option.value === value ? 1 : 0)),
  ).current;
  const previous = useRef(value);
  const [wipe, setWipe] = useState<WipeDirection>('forward');

  useEffect(() => {
    const from = options.findIndex((option) => option.value === previous.current);
    const to = options.findIndex((option) => option.value === value);
    previous.current = value;
    if (from === to || from < 0 || to < 0) return;
    setWipe(to > from ? 'forward' : 'backward');
    const outgoing = fills[from];
    const incoming = fills[to];
    outgoing.stopAnimation();
    incoming.stopAnimation();
    Animated.sequence([
      Animated.timing(outgoing, { toValue: 0, duration: 120, useNativeDriver: true }),
      Animated.timing(incoming, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [fills, options, value]);

  return (
    <View style={styles.row}>
      {options.map((option, index) => {
        const active = option.value === value;
        const fill = fills[index];
        // The active option grows from the edge the wipe enters through; the
        // inactive one retracts toward the opposite edge.
        const origin =
          wipe === 'forward' ? (active ? 'left' : 'right') : active ? 'right' : 'left';
        return (
          <Pressable
            key={option.value}
            focusable={false}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            accessibilityHint={option.hint}
            accessibilityState={{ selected: active, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.option,
              active && {
                boxShadow: `${SHADOW.activeTab}px ${SHADOW.activeTab}px 0 ${COLORS.ink}`,
              },
              disabled && styles.disabled,
              pressed && !disabled && styles.pressed,
            ]}
          >
            <View pointerEvents="none" style={styles.clip}>
              <Animated.View
                style={[
                  styles.fill,
                  {
                    backgroundColor: option.color ?? COLORS.ink,
                    transformOrigin: origin,
                    transform: [{ scaleX: fill }],
                  },
                ]}
              />
            </View>
            <Text style={styles.label} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {option.label}
            </Text>
            {option.hint ? (
              <Text style={styles.hint} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                {option.hint}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  option: {
    flex: 1,
    height: 56,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    borderRadius: RADII.button,
    borderWidth: 3,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.white,
  },
  // Clips the wipe to the inner rounded shape so no color leaks over the border.
  clip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: RADII.button - 3,
    overflow: 'hidden',
  },
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  disabled: { opacity: 0.5 },
  pressed: { transform: [{ translateY: 1 }] },
  label: { fontFamily: FONTS.heading, fontSize: 15, color: COLORS.ink },
  hint: { fontFamily: FONTS.body, fontSize: 10, color: COLORS.ink, opacity: 0.75 },
});
