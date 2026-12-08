import { CalendarDays, Folder, ImageIcon } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/date";
import type { PostMeta } from "@/lib/notion/mapper";

export function PostCard({ post, isNew }: { post: PostMeta; isNew: boolean }) {
  return (
    <Link
      href={`/${post.slug}`}
      className="card group bg-surface border-border rounded-card flex flex-wrap items-stretch gap-x-6 gap-y-5 border px-7 py-6"
    >
      <div className="flex min-w-0 flex-[999_1_300px] flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <h2 className="group-hover:text-accent-text m-0 text-xl leading-[1.45] font-bold tracking-[-0.015em] transition-colors">
            {post.title}
          </h2>
          {isNew && (
            <span className="bg-accent text-on-accent rounded-full px-2 py-0.5 text-[11px] font-extrabold tracking-[0.04em]">
              NEW
            </span>
          )}
        </div>
        {post.summary && (
          <p className="text-text-3 m-0 line-clamp-2 text-[15px] leading-[1.7]">{post.summary}</p>
        )}
        <div className="border-border text-muted mt-auto flex flex-wrap items-center gap-x-[18px] gap-y-1.5 border-t pt-3.5 text-[13px]">
          {post.category && (
            <span className="text-accent-text flex items-center gap-1.5 font-semibold">
              <Folder size={14} aria-hidden />
              {post.category}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <CalendarDays size={14} aria-hidden />
            <time dateTime={post.date} className="font-mono text-xs">
              {formatDate(post.date)}
            </time>
          </span>
        </div>
      </div>
      {post.thumbnail && (
        <div className="bg-thumb text-muted relative min-h-28 flex-[1_1_168px] overflow-hidden rounded-xl">
          <div className="absolute inset-0 flex items-center justify-center">
            <ImageIcon size={22} aria-hidden />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- 프록시 URL이라 next/image를 쓰지 않는다(DESIGN.md 4장) */}
          <img
            src={post.thumbnail}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
        </div>
      )}
    </Link>
  );
}
