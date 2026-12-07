import { describe, it, expect } from 'vitest';
import { sortByPriorityAndAge } from '../sort';

type Row = { id: string; priority: 'LOW' | 'NORMAL' | 'URGENT'; created_at: string };

const row = (id: string, priority: Row['priority'], created_at: string): Row => ({
  id, priority, created_at,
});

describe('sortByPriorityAndAge', () => {
  it('vrne prazen seznam za prazen vhod', () => {
    expect(sortByPriorityAndAge([])).toEqual([]);
  });

  it('vrne enak element pri enem vnosu', () => {
    const r = row('a', 'LOW', '2026-01-01T00:00:00Z');
    expect(sortByPriorityAndAge([r])).toEqual([r]);
  });

  it('razvrsti po prioriteti URGENT → NORMAL → LOW', () => {
    const low = row('l', 'LOW', '2026-01-01T00:00:00Z');
    const normal = row('n', 'NORMAL', '2026-01-01T00:00:00Z');
    const urgent = row('u', 'URGENT', '2026-01-01T00:00:00Z');
    const result = sortByPriorityAndAge([low, urgent, normal]);
    expect(result.map((r) => r.id)).toEqual(['u', 'n', 'l']);
  });

  it('znotraj iste prioritete sortira najstarejše prve', () => {
    const newer = row('b', 'NORMAL', '2026-05-01T00:00:00Z');
    const older = row('a', 'NORMAL', '2026-01-01T00:00:00Z');
    const result = sortByPriorityAndAge([newer, older]);
    expect(result.map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('kombinira prioriteto in starost', () => {
    const rows: Row[] = [
      row('a', 'LOW', '2026-01-01T00:00:00Z'),
      row('b', 'URGENT', '2026-03-01T00:00:00Z'),
      row('c', 'URGENT', '2026-02-01T00:00:00Z'),
      row('d', 'NORMAL', '2026-01-01T00:00:00Z'),
    ];
    const result = sortByPriorityAndAge(rows);
    expect(result.map((r) => r.id)).toEqual(['c', 'b', 'd', 'a']);
  });

  it('ne mutira vhoda', () => {
    const rows: Row[] = [
      row('a', 'LOW', '2026-01-01T00:00:00Z'),
      row('b', 'URGENT', '2026-01-01T00:00:00Z'),
    ];
    const snapshot = rows.map((r) => r.id);
    sortByPriorityAndAge(rows);
    expect(rows.map((r) => r.id)).toEqual(snapshot);
  });
});
