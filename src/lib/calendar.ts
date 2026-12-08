/** 목록 사이드바 캘린더와 NEW 배지에 쓰는 날짜 계산. 날짜 키는 ISO `yyyy-mm-dd`. */

export type YearMonth = { year: number; month: number }; // month: 1~12

const pad = (n: number) => String(n).padStart(2, "0");

export function dateKey(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** 브라우저 로컬 시간 기준 오늘 날짜 키. */
export function todayKey(now: Date): string {
  return dateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function parseYearMonth(key: string): YearMonth {
  return { year: Number(key.slice(0, 4)), month: Number(key.slice(5, 7)) };
}

export function shiftMonth({ year, month }: YearMonth, delta: number): YearMonth {
  const m0 = month - 1 + delta;
  return { year: year + Math.floor(m0 / 12), month: (((m0 % 12) + 12) % 12) + 1 };
}

/** 일요일 시작 달력 칸. 1일 앞의 빈칸은 null. */
export function monthCells({ year, month }: YearMonth): (number | null)[] {
  const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
}

const dayNumber = (key: string) =>
  Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8, 10))) /
  86_400_000;

/** 오늘을 포함해 최근 `days`일 안에 쓴 글이면 true. 미래 날짜는 false. */
export function isRecent(date: string, today: string, days = 7): boolean {
  const diff = dayNumber(today) - dayNumber(date.slice(0, 10));
  return diff >= 0 && diff < days;
}

/** `yyyy-mm-dd` -> `M월 D일` */
export function formatMonthDay(key: string): string {
  return `${Number(key.slice(5, 7))}월 ${Number(key.slice(8, 10))}일`;
}
