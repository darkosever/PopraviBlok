import type { Enums } from '../database.types';

type IssuePriority = Enums<'issue_priority'>;

export const PRIORITY_RANK: Record<IssuePriority, number> = {
  URGENT: 0,
  NORMAL: 1,
  LOW: 2,
};

export function sortByPriorityAndAge<T extends { priority: IssuePriority; created_at: string }>(
  rows: T[],
): T[] {
  return [...rows].sort((a, b) => {
    const p = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (p !== 0) return p;
    return a.created_at.localeCompare(b.created_at);
  });
}
