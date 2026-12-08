import { CalendarDays, Clock, Folder, ImageIcon } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/date";
import type { PostMeta } from "@/lib/notion/mapper";
import { siteConfig } from "@/site.config";

export function PostHeader({ post, minutes }: { post: PostMeta; minutes: number }) {
  const { author } = siteConfig;
  return (
    <>
      <div className="border-border flex flex-col gap-[18px] border-b pb-6">
        {post.category && (
          <Link
            href={`/?category=${encodeURIComponent(post.category)}`}
            className="bg-accent-soft text-accent-text flex items-center gap-1.5 self-start rounded-full px-3 py-[5px] text-[13px] font-bold"
          >
            <Folder size={14} aria-hidden />
            {post.category}
          </Link>
        )}
        <h1 className="m-0 text-[38px] leading-[1.35] font-extrabold tracking-[-0.025em]">
          {post.title}
        </h1>
        <div className="text-muted flex flex-wrap items-center gap-x-[18px] gap-y-2 text-sm">
          <span className="text-text-2 flex items-center gap-2 font-semibold">
            <span className="border-accent size-7 rounded-[9px] border-2 p-0.5">
              {/* eslint-disable-next-line @next/next/no-img-element -- 정적 SVG라 최적화 불필요 */}
              <img
                src={author.avatar}
                alt=""
                width={20}
                height={20}
                className="bg-soft block size-full rounded-md object-cover"
              />
            </span>
            {author.name}
          </span>
          <span className="flex items-center gap-1.5">
            <CalendarDays size={15} aria-hidden />
            <time dateTime={post.date} className="font-mono text-[13px]">
              {formatDate(post.date)}
            </time>
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={15} aria-hidden />약 {minutes}분
          </span>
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
