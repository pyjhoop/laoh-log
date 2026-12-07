import Link from "next/link";
import type { PostMeta } from "@/lib/notion/mapper";

export function RelatedPosts({ category, posts }: { category: string; posts: PostMeta[] }) {
  if (!posts.length) return null;
  return (
    <section className="bg-surface border-border rounded-card flex flex-col gap-1 border p-5">
      <h2 className="text-muted m-0 mb-2 text-[13px] font-bold tracking-[0.04em]">
        {category}의 다른 글
      </h2>
      {posts.map((p) => (
        <Link
          key={p.id}
          href={`/${p.slug}`}
          className="text-text-2 hover:bg-soft rounded-lg px-3 py-2.5 text-sm leading-[1.5]"
        >
          {p.title}
        </Link>
      ))}
    </section>
  );
}
