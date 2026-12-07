import type { Enums } from '../database.types';

type IssueStatus = Enums<'issue_status'>;

export const COUNTED_STATUSES = [
  'NEW',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'REOPENED',
  'CLOSED',
  'REJECTED',
] as const satisfies readonly IssueStatus[];

export type CountedStatus = (typeof COUNTED_STATUSES)[number];

export function countByStatus<T extends { status: IssueStatus }>(
  rows: T[],
): Record<CountedStatus, number> {
  const counts = Object.fromEntries(
    COUNTED_STATUSES.map((s) => [s, 0]),
  ) as Record<CountedStatus, number>;

  for (const r of rows) {
    if ((COUNTED_STATUSES as readonly IssueStatus[]).includes(r.status)) {
      counts[r.status as CountedStatus] += 1;
    }
  }
  return counts;
}
