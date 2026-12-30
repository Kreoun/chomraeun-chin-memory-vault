import { Photo } from '../types';

export interface StreakDay {
  dateKey: string;
  date: Date;
  count: number;
  hasUpload: boolean;
  isToday: boolean;
}

export interface MemoryStreakInfo {
  currentStreak: number;
  bestStreak: number;
  totalActiveDays: number;
  addedToday: boolean;
  todayCount: number;
  streakAtRisk: boolean;
  last7Days: StreakDay[];
}

export function toLocalDateKey(dateInput: Date | string): string | null {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const shifted = new Date(y, m - 1, d + deltaDays);
  const year = shifted.getFullYear();
  const month = String(shifted.getMonth() + 1).padStart(2, '0');
  const day = String(shifted.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function calculateMemoryStreak(
  photos: Photo[],
  referenceDate: Date = new Date()
): MemoryStreakInfo {
  const todayKey = toLocalDateKey(referenceDate) || toLocalDateKey(new Date())!;
  const yesterdayKey = shiftDateKey(todayKey, -1);

  const dayCounts: Record<string, number> = {};
  for (const photo of photos) {
    const key = toLocalDateKey(photo.uploadedAt || photo.date);
    if (!key) continue;
    // Only count days up to today so future-dated entries don't skew the daily vault streak
    if (key <= todayKey) {
      dayCounts[key] = (dayCounts[key] || 0) + 1;
    }
  }

  const uniqueDays = Object.keys(dayCounts).sort();
  const totalActiveDays = uniqueDays.length;
  const todayCount = dayCounts[todayKey] || 0;
  const addedToday = todayCount > 0;
  const addedYesterday = (dayCounts[yesterdayKey] || 0) > 0;

  let currentStreak = 0;
  if (addedToday || addedYesterday) {
    let cursor = addedToday ? todayKey : yesterdayKey;
    while ((dayCounts[cursor] || 0) > 0) {
      currentStreak += 1;
      cursor = shiftDateKey(cursor, -1);
    }
  }

  let bestStreak = 0;
  let running = 0;
  let prevDay: string | null = null;
  for (const day of uniqueDays) {
    if (prevDay && shiftDateKey(prevDay, 1) === day) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) {
      bestStreak = running;
    }
    prevDay = day;
  }

  const last7Days: StreakDay[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dateKey = shiftDateKey(todayKey, offset);
    const count = dayCounts[dateKey] || 0;
    last7Days.push({
      dateKey,
      date: parseDateKey(dateKey),
      count,
      hasUpload: count > 0,
      isToday: offset === 0,
    });
  }

  return {
    currentStreak,
    bestStreak,
    totalActiveDays,
    addedToday,
    todayCount,
    streakAtRisk: !addedToday && addedYesterday,
    last7Days,
  };
}
