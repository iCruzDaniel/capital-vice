import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, SCREEN_BOTTOM_SPACE, SCREEN_PADDING } from '../theme/tokens';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  contentStyle?: ViewStyle;
  testID?: string;
  scrollRef?: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
}

export function Screen({ children, scroll = true, contentStyle, testID, scrollRef }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: insets.top + 12,
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: SCREEN_BOTTOM_SPACE + insets.bottom,
  };

  const body = <View style={[styles.content, padding, contentStyle]}>{children}</View>;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {scroll ? (
        <ScrollView
          ref={scrollRef}
          testID={testID}
          style={styles.root}
          contentContainerStyle={styles.grow}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {body}
        </ScrollView>
      ) : (
        <View testID={testID} style={styles.root}>
          {body}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  grow: { flexGrow: 1 },
  content: { flexGrow: 1, gap: 14 },
});
