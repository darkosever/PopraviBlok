import { describe, it, expect } from 'vitest';
import { ageInDays } from '../age';

describe('ageInDays', () => {
  it('vrne 0 za isti trenutek', () => {
    const now = new Date('2026-06-01T12:00:00Z');
    expect(ageInDays('2026-06-01T12:00:00Z', now)).toBe(0);
  });

  it('vrne 0 za prihodnost (clock skew)', () => {
    const now = new Date('2026-06-01T12:00:00Z');
    expect(ageInDays('2026-06-02T12:00:00Z', now)).toBe(0);
  });

  it('vrne 1 za točno 24 ur nazaj', () => {
    const now = new Date('2026-06-02T12:00:00Z');
    expect(ageInDays('2026-06-01T12:00:00Z', now)).toBe(1);
  });

  it('vrne 30 za točno 30 dni nazaj', () => {
    const now = new Date('2026-07-01T00:00:00Z');
    expect(ageInDays('2026-06-01T00:00:00Z', now)).toBe(30);
  });

  it('vrne 0 pri razliki manj kot 24 ur', () => {
    const now = new Date('2026-06-02T11:59:59Z');
    expect(ageInDays('2026-06-01T12:00:00Z', now)).toBe(0);
  });

  it('vrne 1 ob robnem primeru 23:59:59 → naslednji dan 00:00:00 ni dovolj', () => {
    const now = new Date('2026-06-02T11:59:59Z');
    expect(ageInDays('2026-06-01T12:00:00Z', now)).toBe(0);
    const now2 = new Date('2026-06-02T12:00:00Z');
    expect(ageInDays('2026-06-01T12:00:00Z', now2)).toBe(1);
  });
});
