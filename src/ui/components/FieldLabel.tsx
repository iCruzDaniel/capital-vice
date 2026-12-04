import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { neoSurface } from '../theme/neo';
import { COLORS, FONTS } from '../theme/tokens';

interface FieldLabelProps {
  label: string;
  info?: string;
}

/** Label with a small (i) button that opens a readable explanation. */
export function FieldLabel({ label, info }: FieldLabelProps) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {info ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Qué significa ${label}`}
            accessibilityHint="Abre una explicación del campo"
            hitSlop={8}
            onPress={() => setOpen(true)}
            style={({ pressed }) => [styles.infoButton, pressed && styles.pressed]}
          >
            <Text style={styles.infoMark}>i</Text>
          </Pressable>
          <Modal
            visible={open}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={() => setOpen(false)}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar explicación"
              style={styles.backdrop}
              onPress={() => setOpen(false)}
            >
              <View
                accessibilityViewIsModal
                style={styles.card}
                onStartShouldSetResponder={() => true}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>i</Text>
                  </View>
                  <Text style={styles.cardTitle}>{label}</Text>
                </View>
                <Text style={styles.cardText}>{info}</Text>
                <Text style={styles.dismiss}>Toca fuera para cerrar.</Text>
              </View>
            </Pressable>
          </Modal>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  label: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.ink,
  },
  infoButton: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.65 },
  infoMark: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    lineHeight: 12,
    color: COLORS.ink,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(26, 16, 51, 0.62)',
  },
  card: {
    ...neoSurface,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 360,
    gap: 10,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    color: COLORS.ink,
  },
  cardTitle: {
    flex: 1,
    fontFamily: FONTS.heading,
    fontSize: 18,
    color: COLORS.ink,
  },
  cardText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.ink,
  },
  dismiss: {
    fontFamily: FONTS.body,
    fontSize: 10,
    color: COLORS.ink,
    opacity: 0.55,
  },
});
