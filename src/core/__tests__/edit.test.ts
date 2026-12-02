import { DEFAULT_CONFIG } from '../config';
import { canEditTransaction } from '../edit';

describe('ventana de edición', () => {
  it('T17: editar a las 25 h se rechaza', () => {
    const now = 1_000_000_000;
    const result = canEditTransaction(
      { timestamp: now - 25 * 3_600_000, deletedAt: null },
      now,
      DEFAULT_CONFIG,
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('EDIT_WINDOW_CLOSED');
  });

  it('permite editar dentro de las 24 h', () => {
    const now = 1_000_000_000;
    expect(
      canEditTransaction({ timestamp: now - 23 * 3_600_000, deletedAt: null }, now, DEFAULT_CONFIG).allowed,
    ).toBe(true);
  });

  it('no permite editar filas eliminadas', () => {
    const now = 1_000_000_000;
    expect(canEditTransaction({ timestamp: now, deletedAt: now }, now, DEFAULT_CONFIG).allowed).toBe(false);
  });
});
