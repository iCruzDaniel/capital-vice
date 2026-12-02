import type { Category } from '@core/types';
import type { SQLiteDatabase } from 'expo-sqlite';

import { all, get, run } from '../db/database';
import { toCategory } from '../mappers';
import type { CategoryRow } from '../sqliteTypes';

export async function listCategories(
  db: SQLiteDatabase,
  includeArchived = false,
): Promise<Category[]> {
  const rows = await all<CategoryRow>(
    db,
    `SELECT * FROM categories ${includeArchived ? '' : 'WHERE archived = 0'} ORDER BY sort_order ASC, name ASC`,
  );
  return rows.map(toCategory);
}

export async function findCategory(db: SQLiteDatabase, id: string): Promise<Category | null> {
  const row = await get<CategoryRow>(db, 'SELECT * FROM categories WHERE id = ?', [id]);
  return row ? toCategory(row) : null;
}

export async function insertCategory(db: SQLiteDatabase, category: Category): Promise<void> {
  await run(
    db,
    'INSERT INTO categories (id, parent_id, name, color, sort_order, archived) VALUES (?, ?, ?, ?, ?, ?)',
    [category.id, category.parentId, category.name, category.color, category.sortOrder, category.archived ? 1 : 0],
  );
}

export async function countCategories(db: SQLiteDatabase): Promise<number> {
  const row = await get<{ total: number }>(db, 'SELECT COUNT(*) AS total FROM categories');
  return row?.total ?? 0;
}

export async function nextCategorySortOrder(db: SQLiteDatabase): Promise<number> {
  const row = await get<{ next: number }>(
    db,
    'SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM categories',
  );
  return row?.next ?? 1;
}

export async function updateCategoryParent(
  db: SQLiteDatabase,
  id: string,
  parentId: string | null,
): Promise<void> {
  await run(db, 'UPDATE categories SET parent_id = ? WHERE id = ?', [parentId, id]);
}

export async function updateCategoryFields(
  db: SQLiteDatabase,
  id: string,
  patch: { name?: string; color?: string; sortOrder?: number },
): Promise<void> {
  const sets: string[] = [];
  const params: (string | number)[] = [];
  if (patch.name !== undefined) {
    sets.push('name = ?');
    params.push(patch.name);
  }
  if (patch.color !== undefined) {
    sets.push('color = ?');
    params.push(patch.color);
  }
  if (patch.sortOrder !== undefined) {
    sets.push('sort_order = ?');
    params.push(patch.sortOrder);
  }
  if (sets.length === 0) return;
  params.push(id);
  await run(db, `UPDATE categories SET ${sets.join(', ')} WHERE id = ?`, params);
}

/** Archiving a category archives its whole subtree and the habits inside it. */
export async function setCategoryTreeArchived(
  db: SQLiteDatabase,
  rootId: string,
  archived: boolean,
): Promise<void> {
  const flag = archived ? 1 : 0;
  await run(
    db,
    `WITH RECURSIVE subtree(id) AS (
       SELECT id FROM categories WHERE id = ?
       UNION ALL
       SELECT c.id FROM categories c JOIN subtree s ON c.parent_id = s.id
     )
     UPDATE activities SET archived = ? WHERE category_id IN (SELECT id FROM subtree)`,
    [rootId, flag],
  );
  await run(
    db,
    `WITH RECURSIVE subtree(id) AS (
       SELECT id FROM categories WHERE id = ?
       UNION ALL
       SELECT c.id FROM categories c JOIN subtree s ON c.parent_id = s.id
     )
     UPDATE categories SET archived = ? WHERE id IN (SELECT id FROM subtree)`,
    [rootId, flag],
  );
}
