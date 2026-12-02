import { EconomyError } from '../types';
import type { TreeNode } from '../tree';
import { assertNoCategoryCycle, wouldCreateCategoryCycle } from '../tree';

const tree: TreeNode[] = [
  { id: 'fisica', parentId: null },
  { id: 'cardio', parentId: 'fisica' },
  { id: 'hiit', parentId: 'cardio' },
  { id: 'mental', parentId: null },
  { id: 'ocio', parentId: null },
];

describe('wouldCreateCategoryCycle', () => {
  it('permite mover a raíz', () => {
    expect(wouldCreateCategoryCycle(tree, 'cardio', null)).toBe(false);
  });

  it('permite mover bajo una rama no relacionada', () => {
    expect(wouldCreateCategoryCycle(tree, 'cardio', 'mental')).toBe(false);
    expect(wouldCreateCategoryCycle(tree, 'mental', 'cardio')).toBe(false);
  });

  it('detecta colgarse de sí misma', () => {
    expect(wouldCreateCategoryCycle(tree, 'fisica', 'fisica')).toBe(true);
  });

  it('detecta colgarse de una descendiente directa', () => {
    expect(wouldCreateCategoryCycle(tree, 'fisica', 'cardio')).toBe(true);
  });

  it('detecta colgarse de una descendiente profunda', () => {
    expect(wouldCreateCategoryCycle(tree, 'fisica', 'hiit')).toBe(true);
  });

  it('permite mover una hoja bajo otra hoja', () => {
    expect(wouldCreateCategoryCycle(tree, 'hiit', 'ocio')).toBe(false);
  });

  it('no cuelga con datos corruptos que ya contienen un ciclo', () => {
    const corrupt: TreeNode[] = [
      { id: 'a', parentId: 'b' },
      { id: 'b', parentId: 'a' },
      { id: 'c', parentId: 'a' },
    ];
    expect(wouldCreateCategoryCycle(corrupt, 'c', 'a')).toBe(false);
  });
});

describe('assertNoCategoryCycle', () => {
  it('lanza CATEGORY_CYCLE ante un ciclo', () => {
    expect(() => assertNoCategoryCycle(tree, 'fisica', 'hiit')).toThrow(EconomyError);
    expect(() => assertNoCategoryCycle(tree, 'fisica', 'hiit')).toThrow(/dentro de sí misma/);
  });

  it('no lanza con un movimiento válido', () => {
    expect(() => assertNoCategoryCycle(tree, 'hiit', 'mental')).not.toThrow();
  });
});
