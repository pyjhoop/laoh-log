import { Folder } from "lucide-react";
import Link from "next/link";
import { WidgetTitle } from "@/components/common/WidgetTitle";
import { formatDate } from "@/lib/date";
import type { PostMeta } from "@/lib/notion/mapper";

export function RelatedPosts({ category, posts }: { category: string; posts: PostMeta[] }) {
  if (!posts.length) return null;
  const title = `${category}의 다른 글`;
  return (
    <section
      aria-label={title}
      className="bg-surface border-border rounded-card flex flex-col gap-1 border px-4 pt-5 pb-3"
    >
      <WidgetTitle icon={Folder} className="mb-1.5">
        {title}
      </WidgetTitle>
      {posts.map((p) => (
        <Link
          key={p.id}
          href={`/${p.slug}`}
          className="group hover:bg-soft rounded-control flex flex-col gap-1 px-2 py-2.5"
        >
          <span className="text-text-2 group-hover:text-accent-text text-sm leading-[1.5] font-medium transition-colors">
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
