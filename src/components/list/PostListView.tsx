"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { buildListQuery, filterList, paginate, parseListQuery } from "@/lib/list";
import type { PostMeta } from "@/lib/notion/mapper";
import { CategoryNav } from "./CategoryNav";
import { EmptyState } from "./EmptyState";
import { Pagination } from "./Pagination";
import { PostCard } from "./PostCard";
import { ProfileCard } from "./ProfileCard";
import { SearchInput } from "./SearchInput";

type Props = {
  posts: PostMeta[];
  categories: { name: string; count: number }[];
  pageSize: number;
};

/** 상태는 URL 쿼리(?category=&q=&page=)에 둔다. 필터, 검색, 페이지 이동은 모두 클라이언트에서 처리한다. */
export function PostListView({ posts, categories, pageSize }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const query = parseListQuery(useSearchParams());

  // 입력 중에는 로컬 값으로 보여주고, URL이 바깥에서 바뀌면(뒤로가기) 그 값을 따른다.
  const [typed, setTyped] = useState({ from: query.q, value: query.q });
  const q = typed.from === query.q ? typed.value : query.q;

  const filtered = filterList(posts, query.category, query.q);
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

  return (
    <>
      <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-5">
        <ProfileCard />
        <CategoryNav
          categories={categories}
          active={query.category}
          onPick={(name) => go({ category: name, page: 1 })}
        />
      </aside>

      <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h1 className="m-0 text-[32px] font-extrabold tracking-[-0.02em]">
              {query.category === "전체" ? "전체 글" : query.category}
            </h1>
            <p className="text-muted m-0 text-[15px]">
              {trimmed
                ? `“${trimmed}” 검색 결과 ${filtered.length}개`
                : `${filtered.length}개의 글`}
            </p>
          </div>
          <SearchInput value={q} onChange={onSearch} />
        </div>

        <div className="flex flex-col gap-4">
          {items.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
          {filtered.length === 0 && <EmptyState />}
        </div>

        {filtered.length > 0 && (
          <Pagination page={page} totalPages={totalPages} onGo={(n) => go({ page: n })} />
        )}
      </section>
    </>
  );
}
