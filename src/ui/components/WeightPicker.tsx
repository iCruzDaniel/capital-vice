import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Weight } from '@core/types';

import { COLORS, FONTS } from '../theme/tokens';

const WEIGHTS: Weight[] = [1, 2, 3, 4, 5];

interface WeightPickerProps {
  value: Weight;
  onChange: (weight: Weight) => void;
}

export function WeightPicker({ value, onChange }: WeightPickerProps) {
  return (
    <View style={styles.row}>
      {WEIGHTS.map((weight) => {
        const active = weight === value;
        return (
          <Pressable
            key={weight}
            accessibilityRole="button"
            accessibilityLabel={`Peso ${weight}`}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(weight)}
            style={({ pressed }) => [
              styles.circle,
              active && styles.active,
              pressed && { opacity: 0.8 },
            ]}
          >
            <Text style={styles.label}>{weight}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  circle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 3,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { backgroundColor: COLORS.yellow, boxShadow: `3px 3px 0 ${COLORS.ink}` },
  label: { fontFamily: FONTS.heading, fontSize: 20, color: COLORS.ink },
});
