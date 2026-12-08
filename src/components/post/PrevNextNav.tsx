import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { PostMeta } from "@/lib/notion/mapper";

const cardClass =
  "flex flex-[1_1_280px] items-center gap-4 rounded-card border border-border bg-surface px-6 py-5";

function NavCard({
  post,
  label,
  empty,
  next,
}: {
  post: PostMeta | null;
  label: string;
  empty: string;
  next?: boolean;
}) {
  const Icon = next ? ChevronRight : ChevronLeft;
  const dir = next ? "flex-row-reverse text-right" : "";
  const body = (title: string, muted: boolean) => (
    <span className="flex min-w-0 flex-col gap-1">
      <span className="text-muted text-[13px]">{label}</span>
      <span
        className={`text-base leading-[1.45] font-bold transition-colors ${
          muted ? "text-muted" : "group-hover:text-accent-text"
        }`}
      >
        {title}
      </span>
    </span>
  );

  if (!post) {
    return (
      <div className={`${cardClass} ${dir}`} aria-disabled="true">
        <span className="bg-soft text-muted flex size-10 shrink-0 items-center justify-center rounded-xl">
          <Icon size={18} aria-hidden />
        </span>
        {body(empty, true)}
      </div>
    );
  }
  return (
    <Link href={`/${post.slug}`} className={`card group ${cardClass} ${dir}`}>
      <span className="bg-accent-soft text-accent-text flex size-10 shrink-0 items-center justify-center rounded-xl">
        <Icon size={18} aria-hidden />
      </span>
      {body(post.title, false)}
    </Link>
  );
}

/** 이전 글은 더 오래된 글, 다음 글은 더 최근 글. */
export function PrevNextNav({ prev, next }: { prev: PostMeta | null; next: PostMeta | null }) {
  return (
    <nav aria-label="이전 글, 다음 글" className="flex flex-wrap gap-4">
      <NavCard post={prev} label="이전 글" empty="아직 이전 글이 없습니다" />
      <NavCard post={next} label="다음 글" empty="아직 다음 글이 없습니다" next />
    </nav>
  );
}
