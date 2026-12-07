import type { Enums } from '../database.types';

type IssueStatus = Enums<'issue_status'>;
type IssuePriority = Enums<'issue_priority'>;

export type FilterState = {
  statuses: IssueStatus[];
  categories: string[];
  priorities: IssuePriority[];
};

type FilterableRow = {
  status: IssueStatus;
  priority: IssuePriority;
  category_id: string;
};

export function filterIssues<T extends FilterableRow>(rows: T[], f: FilterState): T[] {
  return rows.filter((r) => {
    if (f.statuses.length > 0 && !f.statuses.includes(r.status)) return false;
    if (f.priorities.length > 0 && !f.priorities.includes(r.priority)) return false;
    if (f.categories.length > 0 && !f.categories.includes(r.category_id)) return false;
    return true;
  });
}
