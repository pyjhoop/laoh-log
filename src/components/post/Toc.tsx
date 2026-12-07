"use client";

import { useEffect, useState } from "react";
import type { TocItem } from "@/lib/notion/markdown";

/** h2/h3 목차. IntersectionObserver로 화면 위쪽에 가장 가까운 헤딩을 현재 섹션으로 강조한다. */
export function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string | null>(items[0]?.id ?? null);

  useEffect(() => {
    const els = items
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => el !== null);
    if (!els.length) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        // 보이는 헤딩 중 문서 순서상 첫 번째. 하나도 없으면 이전 강조를 유지한다.
        const first = els.find((el) => visible.has(el.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  if (!items.length) return null;

  return (
    <nav
      aria-label="목차"
      className="bg-surface border-border rounded-card flex flex-col gap-0.5 border p-5"
    >
      <h2 className="text-muted m-0 mb-2 text-[13px] font-bold tracking-[0.04em]">목차</h2>
      {items.map((item) => {
        const on = item.id === active;
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            aria-current={on ? "location" : undefined}
            onClick={() => setActive(item.id)}
            className={`flex min-h-10 items-center rounded-lg px-3 text-sm ${
              item.depth === 3 ? "pl-6" : ""
            } ${on ? "bg-accent-soft text-accent-text font-bold" : "text-text-3 hover:text-text"}`}
          >
            {item.text}
          </a>
        );
      })}
    </nav>
  );
}
