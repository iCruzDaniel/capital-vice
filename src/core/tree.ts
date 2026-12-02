import { EconomyError } from './types';
import type { Id } from './types';

export interface TreeNode {
  id: Id;
  parentId: Id | null;
}

/**
 * Walks the parent chain of `newParentId` and reports whether `movingId` is an
 * ancestor of it, which would close a cycle. Pre-existing cycles in the data are
 * tolerated by the visited guard instead of looping forever.
 */
export function wouldCreateCategoryCycle(
  nodes: readonly TreeNode[],
  movingId: Id,
  newParentId: Id | null,
): boolean {
  if (newParentId === null) return false;

  const parentOf = new Map<Id, Id | null>();
  for (const node of nodes) parentOf.set(node.id, node.parentId);

  const visited = new Set<Id>();
  let cursor: Id | null = newParentId;
  while (cursor !== null) {
    if (cursor === movingId) return true;
    if (visited.has(cursor)) return false;
    visited.add(cursor);
    cursor = parentOf.get(cursor) ?? null;
  }
  return false;
}

export function assertNoCategoryCycle(
  nodes: readonly TreeNode[],
  movingId: Id,
  newParentId: Id | null,
): void {
  if (wouldCreateCategoryCycle(nodes, movingId, newParentId)) {
    throw new EconomyError(
      'CATEGORY_CYCLE',
      'No puedes mover una categoría dentro de sí misma ni de una descendiente.',
    );
  }
}
