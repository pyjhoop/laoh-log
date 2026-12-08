import { Mail, Rss } from "lucide-react";
import { siteConfig } from "@/site.config";

function GithubIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

const linkClass =
  "border-border text-text-2 hover:bg-soft rounded-control flex size-11 items-center justify-center border";

export function ProfileCard() {
  const { author, links } = siteConfig;
  return (
    <section
      id="about"
      aria-label="소개"
      className="bg-surface border-border rounded-card flex scroll-mt-4 flex-col items-center gap-3.5 border px-6 pt-7 pb-6 text-center"
    >
      <div className="border-accent size-[92px] rounded-3xl border-[3px] p-1">
        {/* eslint-disable-next-line @next/next/no-img-element -- 정적 SVG라 최적화 불필요 */}
        <img
          src={author.avatar}
          alt={`${author.name} 캐릭터`}
          width={78}
          height={78}
          className="bg-soft size-full rounded-[18px] object-cover"
        />
      </div>
      <div className="flex flex-col gap-0.5">
        <strong className="text-lg font-extrabold">{author.name}</strong>
        <span className="text-muted text-[13px]">{author.role}</span>
      </div>
      <p className="text-text-3 m-0 text-sm leading-[1.65]">{author.bio}</p>
      <div className="flex gap-2">
        <a href={links.github} aria-label="GitHub" className={linkClass}>
          <GithubIcon />
        </a>
        <a href={links.email} aria-label="Email" className={linkClass}>
          <Mail size={18} aria-hidden />
        </a>
        <a href="/feed.xml" aria-label="RSS 피드" className={linkClass}>
          <Rss size={18} aria-hidden />
        </a>
      </div>
    </section>
  );
}
