// Days in a row of practice. One missed day in any seven doesn't break a
// streak, because voices need rest.

const WEEK = 7;

/** Whole days since 1970 for a YYYY-MM-DD date, unaffected by clock changes. */
export function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** Today as YYYY-MM-DD where the singer is. */
export function today(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * `current` is the streak still alive on `on`. `longest` is the best ever. Both
 * count practice days only, not the missed ones.
 */
export function streaks(days: string[], on: string): { current: number; longest: number } {
  const numbers = [...new Set(days.map(dayNumber))].sort((a, b) => a - b);
  let run = 0;
  let longest = 0;
  let last = -Infinity;
  let rested = -Infinity;

  for (const day of numbers) {
    const gap = day - last;
    if (gap === 1) run++;
    else if (gap === 2 && day - 1 - rested >= WEEK) {
      rested = day - 1;
      run++;
    } else {
      run = 1;
      rested = -Infinity;
    }
    last = day;
    longest = Math.max(longest, run);
  }

  const now = dayNumber(on);
  const since = now - last;
  // Today can still be practised, so a streak that reached yesterday is alive,
  // and so is one that missed only yesterday if that day can be a rest.
  const alive = since <= 1 || (since === 2 && now - 1 - rested >= WEEK);
  return { current: alive ? run : 0, longest };
}
