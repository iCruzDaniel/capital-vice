import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { COLORS, FONTS, RADII } from '../theme/tokens';

export interface CategoryFilterItem {
  key: string;
  label: string;
}

interface CategoryFilterProps {
  items: CategoryFilterItem[];
  value: string;
  onChange: (key: string) => void;
}

interface ChipRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Category chips keep their own palette (white with ink border, ink when
 * active). What moves is the navbar transition: the ink active chip glides
 * from the previous position to the selected one instead of switching.
 */
export function CategoryFilter({ items, value, onChange }: CategoryFilterProps) {
  const [rects, setRects] = useState<Record<string, ChipRect>>({});
  const [ready, setReady] = useState(false);
  const [movingTo, setMovingTo] = useState<string | null>(null);
  const x = useRef(new Animated.Value(0)).current;
  const width = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const lastValue = useRef(value);
  const runId = useRef(0);

  const rect = rects[value];

  useEffect(() => {
    if (!rect) return;
    const changed = lastValue.current !== value;
    lastValue.current = value;

    if (!placed.current) {
      x.setValue(rect.x);
      width.setValue(rect.width);
      placed.current = true;
      setReady(true);
      return;
    }
    if (!changed) {
      // Same selection, only remeasured: follow the new geometry instantly.
      x.setValue(rect.x);
      width.setValue(rect.width);
      return;
    }

    const id = ++runId.current;
    setMovingTo(value);
    Animated.parallel([
      Animated.timing(x, { toValue: rect.x, duration: 220, useNativeDriver: false }),
      Animated.timing(width, { toValue: rect.width, duration: 160, useNativeDriver: false }),
    ]).start(({ finished }) => {
      if (finished && runId.current === id) setMovingTo(null);
    });
  }, [rect, value, width, x]);

  const activeLabel = items.find((item) => item.key === value)?.label ?? '';

  return (
    <ScrollView
      horizontal
      nestedScrollEnabled
      scrollsChildToFocus={false}
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      {items.map((item) => {
        const active = item.key === value;
        const showActive = active && !ready;
        return (
          <Pressable
            key={item.key}
            focusable={false}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(item.key)}
            style={({ pressed }) => [
              styles.chip,
              showActive && styles.chipActive,
              pressed && styles.chipPressed,
            ]}
            onLayout={(event) => {
              const { x: chipX, y, width: chipWidth, height } = event.nativeEvent.layout;
              setRects((current) => {
                const previous = current[item.key];
                if (previous && previous.x === chipX && previous.width === chipWidth && previous.y === y && previous.height === height) {
                  return current;
                }
                return { ...current, [item.key]: { x: chipX, y, width: chipWidth, height } };
              });
            }}
          >
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              style={[
                styles.label,
                showActive && styles.labelOnInk,
                movingTo === item.key && styles.labelHidden,
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
      {ready && rect ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pill,
            { top: rect.y, height: rect.height, width, transform: [{ translateX: x }] },
          ]}
        >
          <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.pillLabel}>
            {activeLabel}
          </Text>
        </Animated.View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Horizontal ScrollViews default to flexGrow: 1; pin it to its content height.
  scroll: { flexGrow: 0, flexShrink: 0 },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 2 },
  chip: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.chip,
    borderWidth: 2,
    borderColor: COLORS.ink,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: { backgroundColor: COLORS.ink },
  chipPressed: { opacity: 0.75 },
  pill: {
    position: 'absolute',
    left: 0,
    borderRadius: RADII.chip,
    borderWidth: 2,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pillLabel: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.bg },
  label: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.ink },
  labelOnInk: { color: COLORS.bg },
  labelHidden: { opacity: 0 },
});
