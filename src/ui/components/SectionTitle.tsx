import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, FONTS, TYPE } from '../theme/tokens';

interface SectionTitleProps {
  children: string;
  action?: React.ReactNode;
}

/** Section label with an optional trailing action (chip or button). */
export function SectionTitle({ children, action }: SectionTitleProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.title} maxFontSizeMultiplier={1.2}>
        {children}
      </Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { fontFamily: FONTS.heading, fontSize: TYPE.h2, color: COLORS.ink, flexShrink: 1 },
});
