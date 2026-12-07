import Link from "next/link";
import type { PostMeta } from "@/lib/notion/mapper";

const cardClass =
  "flex flex-[1_1_280px] flex-col gap-1.5 rounded-card border border-border bg-surface px-6 py-5";

function NavCard({
  post,
  label,
  empty,
  right,
}: {
  post: PostMeta | null;
  label: string;
  empty: string;
  right?: boolean;
}) {
  const align = right ? "text-right" : "";
  if (!post) {
    return (
      <div className={`${cardClass} ${align}`} aria-disabled="true">
        <span className="text-muted text-[13px]">{label}</span>
        <span className="text-muted text-base font-bold">{empty}</span>
      </div>
    );
  }
  return (
    <Link href={`/${post.slug}`} className={`card ${cardClass} ${align}`}>
      <span className="text-muted text-[13px]">{label}</span>
      <span className="text-base font-bold">{post.title}</span>
    </Link>
  );
}

/** 이전 글은 더 오래된 글, 다음 글은 더 최근 글. */
export function PrevNextNav({ prev, next }: { prev: PostMeta | null; next: PostMeta | null }) {
  return (
    <nav aria-label="이전 글, 다음 글" className="flex flex-wrap gap-4">
      <NavCard post={prev} label="← 이전 글" empty="아직 이전 글이 없습니다" />
      <NavCard post={next} label="다음 글 →" empty="아직 다음 글이 없습니다" right />
    </nav>
  );
}
