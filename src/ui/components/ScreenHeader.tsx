import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, FONTS, TYPE } from '../theme/tokens';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

/** One header for every screen: title on the left, optional action on the right. */
export function ScreenHeader({ title, subtitle, action }: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text style={styles.h1} maxFontSizeMultiplier={1.2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} maxFontSizeMultiplier={1.2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  text: { flex: 1, gap: 2 },
  h1: { fontFamily: FONTS.heading, fontSize: TYPE.h1, color: COLORS.ink },
  subtitle: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 17, color: COLORS.ink, opacity: 0.75 },
});
