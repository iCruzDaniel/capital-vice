import type { TxKind } from '@core/types';

/** 1485 -> "14.85". Credits are always shown with two decimals. */
export function formatCents(cents: number): string {
  return (Math.round(cents) / 100).toFixed(2);
}

export function formatSigned(cents: number, kind: TxKind | 'GAIN' | 'SPEND'): string {
  const positive = kind === 'EARN' || kind === 'GAIN' || kind === 'ADJUST';
  return `${positive ? '+' : '−'}${formatCents(Math.abs(cents))}`;
}

export function formatMultiplier(multiplier: number): string {
  return `×${multiplier.toFixed(2)}`;
}

export const UNIT_LABEL: Record<string, string> = {
  MIN: 'min',
  REPS: 'reps',
  COUNT: 'veces',
  CUSTOM: 'uds',
};
