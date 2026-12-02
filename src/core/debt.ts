import { roundCents } from './money';
import type { Cents, ConfigSistema } from './types';

/** límiteDeuda = max(10% × saldoEfectivoAlInicioDelDíaLógico, piso) */
export function getDebtLimit(dayStartEffective: Cents, config: ConfigSistema): Cents {
  return Math.max(
    roundCents(Math.max(0, dayStartEffective) * config.deuda_limite_pct),
    config.deuda_piso_creditos,
  );
}

export interface OverdraftInput {
  cost: Cents;
  currentEffectiveBalance: Cents;
  currentDebt: Cents;
  dayStartEffective: Cents;
  config: ConfigSistema;
}

export interface OverdraftResult {
  allowed: boolean;
  deficit: Cents;
  newDebt: Cents;
  debtLimit: Cents;
  reason?: 'DEBT_LIMIT_EXCEEDED';
}

export function evaluateOverdraft(input: OverdraftInput): OverdraftResult {
  const debtLimit = getDebtLimit(input.dayStartEffective, input.config);
  const deficit = Math.max(0, input.cost - Math.max(0, input.currentEffectiveBalance));
  const newDebt = input.currentDebt + deficit;
  const allowed = newDebt <= debtLimit;

  return {
    allowed,
    deficit,
    newDebt,
    debtLimit,
    reason: allowed ? undefined : 'DEBT_LIMIT_EXCEEDED',
  };
}

export interface GainToDebtInput {
  gainAmount: Cents;
  currentDebt: Cents;
  config: ConfigSistema;
}

export interface GainToDebtResult {
  adjustedGain: Cents;
  debtPaid: Cents;
  remainingDebt: Cents;
  lotAmount: Cents;
}

/** Con deuda > 0 toda ganancia se multiplica ×0.8 y se aplica primero a la deuda. */
export function applyGainToDebt(input: GainToDebtInput): GainToDebtResult {
  if (input.currentDebt <= 0) {
    return {
      adjustedGain: input.gainAmount,
      debtPaid: 0,
      remainingDebt: 0,
      lotAmount: input.gainAmount,
    };
  }

  const adjustedGain = roundCents(input.gainAmount * input.config.deuda_factor_ganancia);
  const debtPaid = Math.min(adjustedGain, input.currentDebt);
  return {
    adjustedGain,
    debtPaid,
    remainingDebt: input.currentDebt - debtPaid,
    lotAmount: adjustedGain - debtPaid,
  };
}
