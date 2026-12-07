import { describe, it, expect } from 'vitest';
import { countByStatus, COUNTED_STATUSES } from '../count';

type Row = { id: string; status: 'NEW' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'REOPENED' | 'CLOSED' | 'REJECTED' | 'MERGED' };

describe('countByStatus', () => {
  it('vrne vse znane statuse z vrednostjo 0 pri praznem vhodu', () => {
    const result = countByStatus([]);
    expect(Object.keys(result).sort()).toEqual([...COUNTED_STATUSES].sort());
    for (const s of COUNTED_STATUSES) {
      expect(result[s]).toBe(0);
    }
  });

  it('pravilno šteje mešanico statusov', () => {
    const rows: Row[] = [
      { id: '1', status: 'NEW' },
      { id: '2', status: 'NEW' },
      { id: '3', status: 'ASSIGNED' },
      { id: '4', status: 'IN_PROGRESS' },
      { id: '5', status: 'RESOLVED' },
      { id: '6', status: 'REOPENED' },
      { id: '7', status: 'CLOSED' },
      { id: '8', status: 'REJECTED' },
    ];
    const result = countByStatus(rows);
    expect(result).toEqual({
      NEW: 2,
      ASSIGNED: 1,
      IN_PROGRESS: 1,
      RESOLVED: 1,
      REOPENED: 1,
      CLOSED: 1,
      REJECTED: 1,
    });
  });

  it('ignorira MERGED', () => {
    const rows: Row[] = [
      { id: '1', status: 'MERGED' },
      { id: '2', status: 'MERGED' },
      { id: '3', status: 'NEW' },
    ];
    const result = countByStatus(rows);
    expect(result.NEW).toBe(1);
    // MERGED ne obstaja v ključih
    expect('MERGED' in result).toBe(false);
    // ostali ostanejo 0
    expect(result.ASSIGNED).toBe(0);
  });

  it('rezultat vsebuje točno COUNTED_STATUSES ključe', () => {
    const result = countByStatus([]);
    expect(Object.keys(result).sort()).toEqual([...COUNTED_STATUSES].sort());
  });
});
