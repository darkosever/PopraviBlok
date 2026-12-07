const DAY_MS = 24 * 60 * 60 * 1000;

export function ageInDays(createdAt: string, now: Date = new Date()): number {
  const created = new Date(createdAt).getTime();
  const diff = now.getTime() - created;
  if (diff <= 0) return 0;
  return Math.floor(diff / DAY_MS);
}
