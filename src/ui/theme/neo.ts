import type { ViewStyle } from 'react-native';

import { BORDER_WIDTH, COLORS, RADII, SHADOW } from './tokens';

/** Hard, unblurred drop shadow: the core of the neo-brutalist look. */
export function neoShadow(offset: number = SHADOW.card): ViewStyle {
  return { boxShadow: `${offset}px ${offset}px 0 ${COLORS.ink}` };
}

export const neoBorder: ViewStyle = {
  borderWidth: BORDER_WIDTH.strong,
  borderColor: COLORS.ink,
};

export const neoSurface: ViewStyle = {
  ...neoBorder,
  borderRadius: RADII.card,
  backgroundColor: COLORS.white,
  ...neoShadow(),
};
