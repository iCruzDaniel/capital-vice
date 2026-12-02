import { DEFAULT_CONFIG } from '../config';
import { canChangeWeight } from '../weight';

const DAY = 86_400_000;

describe('cambio de peso', () => {
  it('T19: el segundo cambio en 10 días se rechaza', () => {
    const now = Date.UTC(2026, 5, 1);
    const result = canChangeWeight({ weightUpdatedAt: now - 10 * DAY }, now, DEFAULT_CONFIG);
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('WEIGHT_COOLDOWN');
    expect(result.nextAllowedAt).toBe(now - 10 * DAY + 30 * DAY);
  });

  it('permite el primer cambio', () => {
    expect(canChangeWeight({ weightUpdatedAt: null }, Date.UTC(2026, 5, 1), DEFAULT_CONFIG).allowed).toBe(true);
  });

  it('permite cambiar de nuevo pasados 30 días', () => {
    const now = Date.UTC(2026, 5, 1);
    expect(canChangeWeight({ weightUpdatedAt: now - 31 * DAY }, now, DEFAULT_CONFIG).allowed).toBe(true);
  });
});
