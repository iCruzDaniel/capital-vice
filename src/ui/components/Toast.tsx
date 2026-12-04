import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, FONTS, RADII } from '../theme/tokens';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastInput {
  message: string;
  tone?: ToastTone;
  duration?: number;
}

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
  duration: number;
}

interface ToastContextValue {
  toast: ToastState | null;
  showToast: (input: ToastInput | string) => void;
  hideToast: () => void;
}

const DEFAULT_DURATION = 2600;

const TONE_ACCENT: Record<ToastTone, string> = {
  success: COLORS.green,
  error: COLORS.pink,
  info: COLORS.yellow,
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(0);

  const clearTimer = useCallback(() => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const hideToast = useCallback(() => {
    clearTimer();
    setToast(null);
  }, [clearTimer]);

  const showToast = useCallback(
    (input: ToastInput | string) => {
      const next = typeof input === 'string' ? { message: input } : input;
      const duration = next.duration ?? DEFAULT_DURATION;
      const id = nextId.current + 1;
      nextId.current = id;

      clearTimer();
      setToast({
        id,
        message: next.message,
        tone: next.tone ?? 'info',
        duration,
      });
      timer.current = setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
        timer.current = null;
      }, duration);
    },
    [clearTimer],
  );

  useEffect(() => clearTimer, [clearTimer]);

  const value = useMemo<ToastContextValue>(
    () => ({ toast, showToast, hideToast }),
    [hideToast, showToast, toast],
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast debe usarse dentro de <ToastProvider>.');
  return value;
}

export function ToastHost() {
  const { toast } = useToast();
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-10)).current;

  useEffect(() => {
    if (!toast) return;
    opacity.stopAnimation();
    translateY.stopAnimation();
    opacity.setValue(0);
    translateY.setValue(-10);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, toast, translateY]);

  if (!toast) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.host, { top: insets.top + 8 }]}
      accessibilityElementsHidden={false}
      importantForAccessibility="yes"
    >
      <Animated.View
        pointerEvents="none"
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.toast,
          {
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={[styles.accent, { backgroundColor: TONE_ACCENT[toast.tone] }]} />
        <Text style={styles.message} maxFontSizeMultiplier={1.2}>
          {toast.message}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    elevation: 40,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: RADII.card,
    borderWidth: 3,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
    boxShadow: `4px 4px 0 ${COLORS.yellow}`,
  },
  accent: {
    width: 6,
    alignSelf: 'stretch',
    borderRadius: 3,
  },
  message: {
    flex: 1,
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.white,
  },
});
