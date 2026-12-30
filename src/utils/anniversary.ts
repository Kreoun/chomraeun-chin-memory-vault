export interface AnniversaryCountdown {
  nextOccurrenceNumber: number; // e.g., 6 for 6th anniversary
  nextDateIso: string;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isToday: boolean;
  yearProgressPct: number; // 0..100 elapsed since previous anniversary toward next
  elapsedYears: number;
}

function getOrdinal(n: number): string {
  const abs = Math.abs(n);
  const mod100 = abs % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (abs % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function formatOrdinal(n: number, lang: 'en' | 'km'): string {
  return lang === 'km' ? `ទី ${n}` : getOrdinal(n);
}

export function computeNextAnniversaryCountdown(
  isoDate: string,
  now: Date
): AnniversaryCountdown {
  const parts = isoDate.split('-').map(Number);
  const startYear = parts[0] || now.getFullYear();
  const month = (parts[1] || 1) - 1;
  const day = parts[2] || 1;

  const isSameCalendarDay =
    now.getMonth() === month && now.getDate() === day;

  const startDate = new Date(startYear, month, day, 0, 0, 0, 0);

  // If the original milestone is still in the future
  if (startDate.getTime() > now.getTime()) {
    const diffMs = Math.max(0, startDate.getTime() - now.getTime());
    const days = Math.floor(diffMs / 86_400_000);
    const hours = Math.floor((diffMs % 86_400_000) / 3_600_000);
    const minutes = Math.floor((diffMs % 3_600_000) / 60_000);
    const seconds = Math.floor((diffMs % 60_000) / 1000);
    return {
      nextOccurrenceNumber: 0,
      nextDateIso: isoDate,
      days,
      hours,
      minutes,
      seconds,
      isToday: false,
      yearProgressPct: Math.max(5, Math.min(98, 100 - (days / 365) * 100)),
      elapsedYears: 0,
    };
  }

  let nextYear = now.getFullYear();
  let nextDate = new Date(nextYear, month, day, 0, 0, 0, 0);

  if (isSameCalendarDay) {
    const count = Math.max(1, nextYear - startYear);
    return {
      nextOccurrenceNumber: count,
      nextDateIso: `${nextYear}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isToday: true,
      yearProgressPct: 100,
      elapsedYears: count,
    };
  }

  if (nextDate.getTime() <= now.getTime()) {
    nextYear += 1;
    nextDate = new Date(nextYear, month, day, 0, 0, 0, 0);
  }

  const prevDate = new Date(nextYear - 1, month, day, 0, 0, 0, 0);
  const diffMs = Math.max(0, nextDate.getTime() - now.getTime());
  const cycleMs = Math.max(1, nextDate.getTime() - prevDate.getTime());
  const elapsedMs = Math.max(0, now.getTime() - prevDate.getTime());

  const days = Math.floor(diffMs / 86_400_000);
  const hours = Math.floor((diffMs % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diffMs % 3_600_000) / 60_000);
  const seconds = Math.floor((diffMs % 60_000) / 1000);
  const occurrence = Math.max(1, nextYear - startYear);

  return {
    nextOccurrenceNumber: occurrence,
    nextDateIso: `${nextYear}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    days,
    hours,
    minutes,
    seconds,
    isToday: false,
    yearProgressPct: Math.max(0, Math.min(100, (elapsedMs / cycleMs) * 100)),
    elapsedYears: Math.max(0, occurrence - 1),
  };
}
