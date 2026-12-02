import React from 'react';
import { StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';

import { COLORS, FONTS, RADII } from '../theme/tokens';

interface NeoInputProps {
  label?: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
  accessibilityLabel?: string;
  editable?: boolean;
}

export function NeoInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  maxLength,
  accessibilityLabel,
  editable = true,
}: NeoInputProps) {
  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="rgba(26,16,51,0.4)"
        keyboardType={keyboardType}
        maxLength={maxLength}
        editable={editable}
        accessibilityLabel={accessibilityLabel ?? label}
        style={[styles.input, !editable && styles.readOnly]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, gap: 6 },
  label: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.ink },
  input: {
    height: 48,
    borderWidth: 3,
    borderColor: COLORS.ink,
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    fontFamily: FONTS.body,
    fontSize: 16,
    backgroundColor: COLORS.white,
    color: COLORS.ink,
  },
  readOnly: { backgroundColor: COLORS.muted, opacity: 0.75 },
});
