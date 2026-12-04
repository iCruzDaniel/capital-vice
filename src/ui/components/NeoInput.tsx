import React from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { COLORS, FONTS, RADII } from '../theme/tokens';
import { FieldLabel } from './FieldLabel';

interface NeoInputProps {
  label?: string;
  info?: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
  accessibilityLabel?: string;
  editable?: boolean;
  autoFocus?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  inputRef?: React.Ref<React.ComponentRef<typeof TextInput>>;
}

export function NeoInput({
  label,
  info,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  maxLength,
  accessibilityLabel,
  editable = true,
  autoFocus = false,
  containerStyle,
  inputRef,
}: NeoInputProps) {
  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? <FieldLabel label={label} info={info} /> : null}
      <TextInput
        ref={inputRef}
        autoFocus={autoFocus}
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
  wrapper: { gap: 6 },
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
