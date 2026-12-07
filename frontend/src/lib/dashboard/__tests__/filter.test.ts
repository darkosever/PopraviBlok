import { describe, it, expect } from 'vitest';
import { filterIssues, type FilterState } from '../filter';

type Row = {
  id: string;
  status: 'NEW' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'REOPENED';
  priority: 'LOW' | 'NORMAL' | 'URGENT';
  category_id: string;
};

const rows: Row[] = [
  { id: 'r1', status: 'NEW',         priority: 'URGENT', category_id: 'cat-elec' },
  { id: 'r2', status: 'ASSIGNED',    priority: 'NORMAL', category_id: 'cat-water' },
  { id: 'r3', status: 'IN_PROGRESS', priority: 'LOW',    category_id: 'cat-elec' },
  { id: 'r4', status: 'RESOLVED',    priority: 'NORMAL', category_id: 'cat-heat' },
  { id: 'r5', status: 'REOPENED',    priority: 'URGENT', category_id: 'cat-water' },
];

const empty: FilterState = { statuses: [], categories: [], priorities: [] };

describe('filterIssues', () => {
  it('prazni filtri vrnejo vse', () => {
    expect(filterIssues(rows, empty).map((r) => r.id)).toEqual(['r1', 'r2', 'r3', 'r4', 'r5']);
  });

  it('filtrira samo po statusu', () => {
    const result = filterIssues(rows, { ...empty, statuses: ['NEW', 'ASSIGNED'] });
    expect(result.map((r) => r.id)).toEqual(['r1', 'r2']);
  });

  it('filtrira samo po prioriteti', () => {
    const result = filterIssues(rows, { ...empty, priorities: ['URGENT'] });
    expect(result.map((r) => r.id)).toEqual(['r1', 'r5']);
  });

  it('filtrira samo po kategoriji', () => {
    const result = filterIssues(rows, { ...empty, categories: ['cat-water'] });
    expect(result.map((r) => r.id)).toEqual(['r2', 'r5']);
  });

  it('kombinira vse tri filtre (AND med skupinami)', () => {
    const result = filterIssues(rows, {
      statuses: ['NEW', 'REOPENED'],
      priorities: ['URGENT'],
      categories: ['cat-elec', 'cat-water'],
    });
    expect(result.map((r) => r.id)).toEqual(['r1', 'r5']);
  });

  it('znotraj skupine je OR', () => {
    const result = filterIssues(rows, { ...empty, categories: ['cat-elec', 'cat-heat'] });
    expect(result.map((r) => r.id)).toEqual(['r1', 'r3', 'r4']);
  });

  it('neznana kategorija izloči vse', () => {
    const result = filterIssues(rows, { ...empty, categories: ['cat-ghost'] });
    expect(result).toEqual([]);
  });

  it('ne mutira vhoda', () => {
    const snapshot = rows.map((r) => r.id);
    filterIssues(rows, { ...empty, statuses: ['NEW'] });
    expect(rows.map((r) => r.id)).toEqual(snapshot);
  });
});
