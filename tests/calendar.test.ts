import { describe, expect, it } from "vitest";
import {
  dateKey,
  formatMonthDay,
  isRecent,
  monthCells,
  parseYearMonth,
  shiftMonth,
  todayKey,
} from "@/lib/calendar";

describe("calendar", () => {
  it("날짜 키를 만든다", () => {
    expect(dateKey(2026, 3, 7)).toBe("2026-03-07");
    expect(todayKey(new Date(2026, 11, 8, 23, 59))).toBe("2026-12-08");
    expect(parseYearMonth("2026-12-02")).toEqual({ year: 2026, month: 12 });
    expect(formatMonthDay("2026-03-07")).toBe("3월 7일");
  });

  it("달을 넘기면 해도 바뀐다", () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
    expect(shiftMonth({ year: 2026, month: 5 }, -17)).toEqual({ year: 2024, month: 12 });
  });

  it("일요일 시작 달력 칸을 만든다", () => {
    // 2026년 12월 1일은 화요일
    const cells = monthCells({ year: 2026, month: 12 });
    expect(cells.slice(0, 3)).toEqual([null, null, 1]);
    expect(cells.at(-1)).toBe(31);
    expect(cells).toHaveLength(2 + 31);
    expect(monthCells({ year: 2028, month: 2 }).at(-1)).toBe(29);
  });

  it("최근 7일 안의 글만 NEW", () => {
    expect(isRecent("2026-12-08", "2026-12-08")).toBe(true);
    expect(isRecent("2026-12-02", "2026-12-08")).toBe(true);
    expect(isRecent("2026-12-01", "2026-12-08")).toBe(false);
    expect(isRecent("2026-12-09", "2026-12-08")).toBe(false);
    expect(isRecent("2026-12-31", "2027-01-02")).toBe(true);
  });
});
