import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeIcon, PlusCircleIcon, VaultIcon } from './icons';
import { COLORS, FONTS, NAV_BOTTOM, NAV_HEIGHT, RADII, SHADOW, TYPE } from '../theme/tokens';

const TABS = ['Inicio', 'Registrar', 'Bóveda'] as const;
const TAB_HEIGHT = 52;

const LABELS: Record<string, { label: string; icon: 'home' | 'plus' | 'vault' }> = {
  Inicio: { label: 'Inicio', icon: 'home' },
  Registrar: { label: 'Registrar', icon: 'plus' },
  'Bóveda': { label: 'Bóveda', icon: 'vault' },
};

function TabIcon({ icon, color }: { icon: 'home' | 'plus' | 'vault'; color: string }) {
  if (icon === 'home') return <HomeIcon color={color} />;
  if (icon === 'plus') return <PlusCircleIcon color={color} />;
  return <VaultIcon color={color} />;
}

/**
 * Fixed-height bar that never moves between screens. Switching tabs slides the
 * shared yellow pill to the next icon instead of re-mounting the bar.
 */
export function NeoNav({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [trackWidth, setTrackWidth] = useState(0);
  const activeName = state.routes[state.index]?.name ?? TABS[0];
  const activeVisual = Math.max(0, TABS.indexOf(activeName as (typeof TABS)[number]));
  const position = useRef(new Animated.Value(activeVisual)).current;

  useEffect(() => {
    Animated.spring(position, {
      toValue: activeVisual,
      useNativeDriver: true,
      friction: 9,
      tension: 80,
    }).start();
  }, [activeVisual, position]);

  const slot = trackWidth > 0 ? trackWidth / TABS.length : 0;
  const pillWidth = Math.max(0, slot - 6);
  const translateX = Animated.multiply(position, slot);

  return (
    <View
      style={[styles.wrapper, { bottom: NAV_BOTTOM + insets.bottom }]}
      pointerEvents="box-none"
    >
      <View style={styles.bar}>
        <View
          style={styles.track}
          onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
        >
          {pillWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.pill, { width: pillWidth, transform: [{ translateX }] }]}
            />
          ) : null}
          {TABS.map((name, visualIndex) => {
            const route = state.routes.find((item) => item.name === name);
            if (!route) return null;
            const focused = state.index === state.routes.indexOf(route);
            const meta = LABELS[name];
            const { options } = descriptors[route.key];
            const scale = position.interpolate({
              inputRange: [visualIndex - 1, visualIndex, visualIndex + 1],
              outputRange: [0.86, 1.08, 0.86],
              extrapolate: 'clamp',
            });
            const labelOpacity = position.interpolate({
              inputRange: [visualIndex - 1, visualIndex, visualIndex + 1],
              outputRange: [0.55, 1, 0.55],
              extrapolate: 'clamp',
            });
            const onPress = () => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? meta.label}
                onPress={onPress}
                style={styles.tab}
              >
                <Animated.View style={{ transform: [{ scale }] }}>
                  <TabIcon icon={meta.icon} color={COLORS.ink} />
                </Animated.View>
                <Animated.Text
                  style={[styles.tabLabel, { opacity: labelOpacity }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.1}
                >
                  {meta.label}
                </Animated.Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: NAV_BOTTOM,
    height: NAV_HEIGHT,
    justifyContent: 'center',
  },
  bar: {
    height: NAV_HEIGHT,
    paddingHorizontal: 6,
    backgroundColor: COLORS.white,
    borderWidth: 3,
    borderColor: COLORS.ink,
    borderRadius: RADII.nav,
    boxShadow: `${SHADOW.nav}px ${SHADOW.nav}px 0 ${COLORS.ink}`,
  },
  track: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  pill: {
    position: 'absolute',
    left: 3,
    top: (NAV_HEIGHT - 6 - TAB_HEIGHT) / 2,
    height: TAB_HEIGHT,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.yellow,
    boxShadow: `${SHADOW.activeTab}px ${SHADOW.activeTab}px 0 ${COLORS.ink}`,
  },
  tab: {
    flex: 1,
    height: TAB_HEIGHT,
    flexShrink: 0,
    marginHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabLabel: { fontFamily: FONTS.bodyBold, fontSize: TYPE.tiny, color: COLORS.ink },
});
