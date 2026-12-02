import { evaluateOverdraft, getDebtLimit } from './debt';
import { roundCents } from './money';
import type { Cents, ConfigSistema } from './types';

/** topeDiario = 30% × saldoEfectivoAlInicioDelDíaLógico */
export function getDailySpendCap(dayStartEffective: Cents, config: ConfigSistema): Cents {
  return roundCents(Math.max(0, dayStartEffective) * config.tope_gasto_diario_pct);
}

export interface SpendPolicyInput {
  cost: Cents;
  currentEffectiveBalance: Cents;
  currentDebt: Cents;
  dayStartEffective: Cents;
  spentToday: Cents;
  config: ConfigSistema;
}

export interface SpendPolicyResult {
  allowed: boolean;
  reason?: 'DAILY_CAP_EXCEEDED' | 'DEBT_LIMIT_EXCEEDED';
  spendableToday: Cents;
  remainingToday: Cents;
  debtLimit: Cents;
  deficit: Cents;
}

/**
 * Normal spend: must fit both the balance and the 30% daily cap.
 * Overdraft (cost > saldo efectivo actual): the cap does not apply; only the
 * debt limit does.
 */
export function evaluateSpendPolicy(input: SpendPolicyInput): SpendPolicyResult {
  const spendableToday = getDailySpendCap(input.dayStartEffective, input.config);
  const debtLimit = getDebtLimit(input.dayStartEffective, input.config);
  const remainingToday = Math.max(0, spendableToday - input.spentToday);
  const availableBalance = Math.max(0, input.currentEffectiveBalance);

  if (input.cost > availableBalance) {
    const overdraft = evaluateOverdraft({
      cost: input.cost,
      currentEffectiveBalance: input.currentEffectiveBalance,
      currentDebt: input.currentDebt,
      dayStartEffective: input.dayStartEffective,
      config: input.config,
    });
    return {
      allowed: overdraft.allowed,
      reason: overdraft.allowed ? undefined : 'DEBT_LIMIT_EXCEEDED',
      spendableToday,
      remainingToday,
      debtLimit,
      deficit: overdraft.deficit,
    };
  }

  const allowed = input.spentToday + input.cost <= spendableToday;
  return {
    allowed,
    reason: allowed ? undefined : 'DAILY_CAP_EXCEEDED',
    spendableToday,
    remainingToday,
    debtLimit,
    deficit: 0,
  };
}
