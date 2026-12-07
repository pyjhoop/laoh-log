import { ImageIcon, User } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/date";
import type { PostMeta } from "@/lib/notion/mapper";
import { siteConfig } from "@/site.config";

export function PostHeader({ post }: { post: PostMeta }) {
  return (
    <>
      <div className="flex flex-col gap-4">
        {post.category && (
          <Link
            href={`/?category=${encodeURIComponent(post.category)}`}
            className="bg-accent-soft text-accent-text self-start rounded-full px-3 py-1 text-[13px] font-bold"
          >
            {post.category}
          </Link>
        )}
        <h1 className="m-0 text-[38px] leading-[1.35] font-extrabold tracking-[-0.025em]">
          {post.title}
        </h1>
        <div className="text-muted flex flex-wrap items-center gap-3 text-sm">
          <span className="text-text-2 flex items-center gap-2 font-medium">
            <span className="bg-border text-muted flex size-7 items-center justify-center rounded-full">
              <User size={15} aria-hidden />
            </span>
            {siteConfig.author.name}
          </span>
          <span aria-hidden>·</span>
          <time dateTime={post.date}>{formatDate(post.date)}</time>
        </div>
      </div>
      {post.thumbnail && (
        <div className="bg-thumb text-muted relative h-[360px] overflow-hidden rounded-[14px]">
          <div className="absolute inset-0 flex items-center justify-center">
            <ImageIcon size={28} aria-hidden />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- 프록시 URL이라 next/image를 쓰지 않는다(DESIGN.md 4장) */}
          <img
            src={post.thumbnail}
            alt=""
            decoding="async"
            className="relative size-full object-cover"
          />
        </div>
      )}
    </>
  );
}
