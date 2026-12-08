"use client";

import { ArrowUp, List, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import type { TocItem } from "@/lib/notion/markdown";

/** 헤딩이 화면 위에서 이 거리 안으로 들어오면 현재 섹션으로 본다(px). */
const ACTIVE_OFFSET = 120;

type Props = {
  items: TocItem[];
  /** 읽은 정도를 잴 본문 요소의 id */
  articleId: string;
  /** "댓글로" 버튼이 가리킬 id */
  commentsId: string;
};

/**
 * h2/h3 목차. 스크롤 위치로 현재 섹션과 읽은 정도(%)를 계산한다.
 * h2에는 01, 02 번호를 붙이고, 왼쪽 세로선 위에서 현재 섹션만 강조색으로 표시한다.
 */
export function Toc({ items, articleId, commentsId }: Props) {
  const [active, setActive] = useState<string | null>(items[0]?.id ?? null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const heads = items
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => el !== null);
    const article = document.getElementById(articleId);
    let raf = 0;

    const update = () => {
      raf = 0;
      const viewport = window.innerHeight;
      const atBottom =
        viewport + window.scrollY >= document.documentElement.scrollHeight - 2;

      let current = heads[0]?.id ?? null;
      for (const el of heads) {
        if (el.getBoundingClientRect().top > ACTIVE_OFFSET) break;
        current = el.id;
      }
      // 마지막 섹션이 짧아 위까지 못 올라와도 페이지 끝이면 마지막 헤딩을 강조한다.
      if (atBottom && heads.length) current = heads[heads.length - 1].id;
      setActive(current);

      if (article) {
        const r = article.getBoundingClientRect();
        const total = r.height - viewport;
        const ratio = total > 0 ? -r.top / total : r.bottom <= viewport ? 1 : 0;
        setProgress(Math.round(Math.min(1, Math.max(0, ratio)) * 100));
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [items, articleId]);

  if (!items.length) return null;

  const activeIndex = items.findIndex((i) => i.id === active);
  // h2에만 01, 02 … 번호를 붙인다.
  const numbers = items.map(
    (item, i) => items.slice(0, i + 1).filter((x) => x.depth === 2).length,
  );

  return (
    <nav
      aria-label="목차"
      className="bg-surface border-border rounded-card flex flex-col gap-3.5 border px-4 pt-5 pb-4"
    >
      <div className="border-border flex flex-col gap-2.5 border-b px-2 pb-3">
        <h2 className="m-0 flex items-center gap-2 text-sm font-bold">
          <List size={16} aria-hidden className="text-accent-text shrink-0" />
          <span className="flex-1">목차</span>
          <span className="text-accent-text font-mono text-xs font-medium">{progress}%</span>
        </h2>
        <div
          role="progressbar"
          aria-label="읽은 정도"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="bg-soft h-1 overflow-hidden rounded-full"
        >
          <div
            className="bg-accent h-full rounded-full transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <ol className="m-0 flex max-h-[min(60vh,560px)] list-none flex-col overflow-y-auto py-0 pr-0 pl-2">
        {items.map((item, i) => {
          const on = i === activeIndex;
          const read = activeIndex > -1 && i < activeIndex;
          const h2 = item.depth === 2;
          return (
            <li key={item.id} className="flex">
              <a
                href={`#${item.id}`}
                aria-current={on ? "location" : undefined}
                onClick={() => setActive(item.id)}
                className={`-ml-0.5 flex min-h-9 flex-1 items-baseline gap-2.5 rounded-r-lg border-l-2 py-2 pr-2.5 leading-[1.5] ${
                  h2 ? "pl-3 text-sm" : "pl-[42px] text-[13px]"
                } ${
                  on
                    ? "border-accent bg-accent-soft text-accent-text font-bold"
                    : `border-border hover:text-text ${read ? "text-text-2" : "text-text-3"} ${
                        h2 ? "font-medium" : "font-normal"
                      }`
                }`}
              >
                {h2 && (
                  <span
                    className={`shrink-0 font-mono text-xs font-medium ${
                      on ? "text-accent-text" : "text-muted"
                    }`}
                  >
                    {String(numbers[i]).padStart(2, "0")}
                  </span>
                )}
                <span>{item.text}</span>
              </a>
            </li>
          );
        })}
      </ol>

      <div className="border-border flex gap-2 border-t pt-3">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0 })}
          className="border-border bg-surface text-text-2 hover:bg-soft rounded-control flex h-10 flex-1 items-center justify-center gap-1.5 border text-[13px] font-semibold"
        >
          <ArrowUp size={15} aria-hidden />
          맨 위로
        </button>
        <a
          href={`#${commentsId}`}
          className="border-border text-text-2 hover:bg-soft rounded-control flex h-10 flex-1 items-center justify-center gap-1.5 border text-[13px] font-semibold"
        >
          <MessageCircle size={15} aria-hidden />
          댓글로
        </a>
      </div>
    </nav>
  );
}
