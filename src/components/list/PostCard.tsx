import { ImageIcon } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/date";
import type { PostMeta } from "@/lib/notion/mapper";

export function PostCard({ post }: { post: PostMeta }) {
  return (
    <Link
      href={`/${post.slug}`}
      className="card bg-surface border-border rounded-card flex flex-wrap items-center gap-6 border px-7 py-6"
    >
      <div className="flex min-w-0 flex-[999_1_320px] flex-col gap-2.5">
        <div className="text-muted flex items-center gap-2.5 text-[13px]">
          {post.category && (
            <span className="bg-soft text-text-2 rounded-full px-2.5 py-[3px] text-xs font-semibold">
              {post.category}
            </span>
          )}
          <span>{formatDate(post.date)}</span>
        </div>
        <h3 className="m-0 text-xl leading-[1.45] font-bold tracking-[-0.01em]">{post.title}</h3>
        {post.summary && (
          <p className="text-text-3 m-0 text-[15px] leading-[1.65]">{post.summary}</p>
        )}
      </div>
      {post.thumbnail && (
        <div className="bg-thumb text-muted relative h-[124px] flex-[0_1_200px] overflow-hidden rounded-xl">
          <div className="absolute inset-0 flex items-center justify-center">
            <ImageIcon size={22} aria-hidden />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- 프록시 URL이라 next/image를 쓰지 않는다(DESIGN.md 4장) */}
          <img
            src={post.thumbnail}
            alt=""
            loading="lazy"
            decoding="async"
            className="relative size-full object-cover"
          />
        </div>
      )}
    </Link>
  );
}
