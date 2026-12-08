import { CalendarDays, ChevronsLeft, ChevronsRight } from "lucide-react";
import { useState } from "react";
import {
  dateKey,
  monthCells,
  parseYearMonth,
  shiftMonth,
  type YearMonth,
} from "@/lib/calendar";
import { WidgetTitle } from "@/components/common/WidgetTitle";

type Props = {
  counts: Map<string, number>;
  /** 고른 날짜(`yyyy-mm-dd`) 또는 "" */
  selected: string;
  today: string;
  onPick: (date: string) => void;
};

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const pad = (n: number) => String(n).padStart(2, "0");
const navClass =
  "text-accent-text hover:bg-soft flex size-9 items-center justify-center rounded-lg border-0 bg-transparent";

/** 글을 쓴 날을 표시하는 달력. 누르면 그날 글만 보도록 onPick을 부른다. */
export function Calendar({ counts, selected, today, onPick }: Props) {
  const [ym, setYm] = useState<YearMonth>(() => parseYearMonth(selected || today));

  return (
    <section
      aria-label="캘린더"
      className="bg-surface border-border rounded-card flex flex-col gap-3 border px-4 pt-5 pb-4"
    >
      <WidgetTitle icon={CalendarDays}>캘린더</WidgetTitle>
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="이전 달"
          onClick={() => setYm(shiftMonth(ym, -1))}
          className={navClass}
        >
          <ChevronsLeft size={16} aria-hidden />
        </button>
        <strong className="text-accent-text font-mono text-[15px] font-medium" aria-live="polite">
          {ym.year}/{pad(ym.month)}
        </strong>
        <button
          type="button"
          aria-label="다음 달"
          onClick={() => setYm(shiftMonth(ym, 1))}
          className={navClass}
        >
          <ChevronsRight size={16} aria-hidden />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {WEEK.map((w, i) => (
          <span
            key={w}
            className={`h-7 text-xs leading-7 font-semibold ${
              i === 0 ? "text-red-600 dark:text-red-400" : "text-muted"
            }`}
          >
            {w}
          </span>
        ))}
        {monthCells(ym).map((d, i) => {
          if (d === null) return <span key={`blank-${i}`} />;
          const key = dateKey(ym.year, ym.month, d);
          const count = counts.get(key) ?? 0;
          const ring = key === today ? "shadow-[inset_0_0_0_1.5px_var(--accent-text)]" : "";
          if (count === 0) {
            return (
              <span
                key={key}
                className={`text-muted h-[34px] rounded-lg font-mono text-[13px] leading-[34px] ${ring}`}
              >
                {d}
              </span>
            );
          }
          const on = key === selected;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={on}
              aria-label={`${ym.month}월 ${d}일 글 ${count}개`}
              onClick={() => onPick(on ? "" : key)}
              className={`h-[34px] rounded-lg border-0 p-0 font-mono text-[13px] font-bold ${ring} ${
                on ? "bg-accent text-on-accent" : "bg-accent-soft text-accent-text hover:brightness-95"
              }`}
            >
              {d}
            </button>
          );
        })}
      </div>
      <p className="text-muted m-0 flex items-center gap-1.5 px-1 text-xs">
        <span
          aria-hidden
          className="bg-accent-soft size-2.5 rounded-[3px] shadow-[inset_0_0_0_1px_var(--accent-text)]"
        />
        글을 쓴 날. 누르면 그날 글만 봅니다.
      </p>
    </section>
  );
}
