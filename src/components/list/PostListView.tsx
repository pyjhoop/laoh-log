"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { formatMonthDay, isRecent, todayKey } from "@/lib/calendar";
import { formatDate } from "@/lib/date";
import {
  ALL_CATEGORY,
  buildListQuery,
  countByDate,
  filterList,
  paginate,
  parseListQuery,
} from "@/lib/list";
import type { PostMeta } from "@/lib/notion/mapper";
import { Calendar } from "./Calendar";
import { CategoryNav } from "./CategoryNav";
import { EmptyState } from "./EmptyState";
import { Pagination } from "./Pagination";
import { PostCard } from "./PostCard";
import { ProfileCard } from "./ProfileCard";
import { RecentPosts } from "./RecentPosts";
import { SearchInput } from "./SearchInput";

type Props = {
  posts: PostMeta[];
  categories: { name: string; count: number }[];
  pageSize: number;
};

const RECENT_COUNT = 5;

/**
 * 3단 목록(왼쪽: 프로필·검색·카테고리, 가운데: 글, 오른쪽: 캘린더·최근 글).
 * 상태는 URL 쿼리(?category=&date=&q=&page=)에 두고, 필터·검색·페이지 이동은 모두 클라이언트에서 처리한다.
 */
export function PostListView({ posts, categories, pageSize }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const query = parseListQuery(useSearchParams());
  // 브라우저 로컬 날짜. NEW 배지와 캘린더의 오늘 표시에 쓴다.
  const [today] = useState(() => todayKey(new Date()));

  // 입력 중에는 로컬 값으로 보여주고, URL이 바깥에서 바뀌면(뒤로가기) 그 값을 따른다.
  const [typed, setTyped] = useState({ from: query.q, value: query.q });
  const q = typed.from === query.q ? typed.value : query.q;

  const filtered = filterList(posts, query);
  const { items, page, totalPages } = paginate(filtered, query.page, pageSize);

  const go = (next: Partial<typeof query>, mode: "push" | "replace" = "push") => {
    const url = `${pathname}${buildListQuery({ ...query, ...next })}`;
    if (mode === "push") router.push(url, { scroll: false });
    else router.replace(url, { scroll: false });
  };

  const onSearch = (value: string) => {
    setTyped({ from: value, value });
    // 타이핑마다 히스토리를 쌓지 않는다.
    go({ q: value, page: 1 }, "replace");
  };

  const trimmed = query.q.trim();
  const title = query.date
    ? `${formatMonthDay(query.date)} 글`
    : query.category === ALL_CATEGORY
      ? "전체 글"
      : query.category;
  const conditions = [
    query.category !== ALL_CATEGORY && query.category,
    query.date && formatDate(query.date),
    trimmed && `“${trimmed}”`,
  ].filter(Boolean);

  return (
    <>
      <aside className="flex min-w-0 flex-[1_1_250px] flex-col gap-4">
        <ProfileCard />
        <SearchInput value={q} onChange={onSearch} />
        <CategoryNav
          categories={categories}
          active={query.category}
          onPick={(name) => go({ category: name, page: 1 })}
        />
      </aside>

      <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
        <div className="border-border-strong flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b px-1 pt-1 pb-4">
          <div className="flex items-baseline gap-2">
            <h1 className="m-0 text-[26px] font-extrabold tracking-[-0.02em]">{title}</h1>
            <span className="text-muted text-base font-medium">({filtered.length})</span>
          </div>
          {conditions.length > 0 && (
            <div className="text-muted flex items-center gap-2 text-sm">
              <span>{conditions.join(" · ")}</span>
              <button
                type="button"
                onClick={() => {
                  setTyped({ from: "", value: "" });
                  go({ category: ALL_CATEGORY, date: "", q: "", page: 1 });
                }}
                className="border-border bg-surface text-text-2 hover:bg-soft h-9 rounded-full border px-3 text-[13px] font-semibold"
              >
                전체 보기
              </button>
            </div>
          )}
        </div>

        {items.map((post) => (
          <PostCard key={post.id} post={post} isNew={isRecent(post.date, today)} />
        ))}
        {filtered.length === 0 && <EmptyState />}

        {filtered.length > 0 && (
          <Pagination page={page} totalPages={totalPages} onGo={(n) => go({ page: n })} />
        )}
      </section>

      <aside className="grid min-w-0 flex-[1_1_250px] grid-cols-[repeat(auto-fit,minmax(250px,1fr))] content-start gap-4">
        <Calendar
          counts={countByDate(posts)}
          selected={query.date}
          today={today}
          onPick={(date) => go({ date, page: 1 })}
        />
        <RecentPosts posts={posts.slice(0, RECENT_COUNT)} />
      </aside>
    </>
  );
}
