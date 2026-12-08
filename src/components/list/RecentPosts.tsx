import { FileText } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/date";
import type { PostMeta } from "@/lib/notion/mapper";
import { WidgetTitle } from "@/components/common/WidgetTitle";

export function RecentPosts({ posts }: { posts: PostMeta[] }) {
  if (posts.length === 0) return null;
  return (
    <section
      aria-label="최근 글"
      className="bg-surface border-border rounded-card flex flex-col gap-1 border px-4 pt-5 pb-3"
    >
      <WidgetTitle icon={FileText} className="mb-1.5">
        최근 글
      </WidgetTitle>
      {posts.map((p) => (
        <Link
          key={p.id}
          href={`/${p.slug}`}
          className="group hover:bg-soft rounded-control flex flex-col gap-1 px-2 py-2.5"
        >
          <span className="text-text-2 group-hover:text-accent-text line-clamp-2 text-sm leading-[1.5] font-medium transition-colors">
            {p.title}
          </span>
          <time dateTime={p.date} className="text-muted font-mono text-xs">
            {formatDate(p.date)}
          </time>
        </Link>
      ))}
    </section>
  );
}
