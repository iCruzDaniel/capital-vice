import type { Cents } from './types';

/** Rounds to the nearest integer and refuses values outside the safe integer range. */
export function roundCents(value: number): Cents {
  if (!Number.isFinite(value)) {
    throw new Error(`No se puede redondear un valor no finito: ${value}`);
  }
  const rounded = Math.round(value);
  if (!Number.isSafeInteger(rounded)) {
    throw new Error(`Valor de centavos fuera de rango: ${value}`);
  }
  return rounded;
}

/** Multipliers are stored with two decimals so snapshots stay reproducible. */
export function roundMultiplier(value: number): number {
  if (!Number.isFinite(value)) {
    throw new Error(`Multiplicador no finito: ${value}`);
  }
  return Math.round(value * 100) / 100;
}

export function assertCents(value: number, name: string): Cents {
  if (!Number.isInteger(value)) {
    throw new Error(`${name} debe ser un entero de centavos (recibido ${value})`);
  }
  if (!Number.isSafeInteger(value)) {
    throw new Error(`${name} fuera del rango seguro de centavos: ${value}`);
  }
  return value;
}

export function centsToCredits(cents: Cents): number {
  return cents / 100;
}

export function creditsToCents(credits: number): Cents {
  return roundCents(credits * 100);
}

export function sumCents(values: readonly Cents[]): Cents {
  let total = 0;
  for (const value of values) {
    total += value;
  }
  return assertCents(total, 'suma de centavos');
}
