import { Mail, User } from "lucide-react";
import { siteConfig } from "@/site.config";

function GithubIcon() {
  return (
    <svg
      width="16"
      height="16"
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
  "border-border text-text-2 rounded-control flex h-11 flex-1 items-center justify-center gap-1.5 border text-sm font-medium";

export function ProfileCard() {
  const { author, links } = siteConfig;
  return (
    <section
      id="about"
      className="bg-surface border-border flex scroll-mt-4 flex-col gap-4 rounded-card border p-6"
    >
      <div className="flex items-center gap-3.5">
        {/* 아바타 이미지(public/avatar.png)가 아직 없어서 디자인의 아이콘 플레이스홀더를 쓴다. */}
        <div className="bg-border text-muted flex size-14 items-center justify-center rounded-full">
          <User size={26} aria-hidden />
        </div>
        <div className="flex flex-col gap-0.5">
          <strong className="text-[17px]">{author.name}</strong>
          <span className="text-muted text-sm">{author.role}</span>
        </div>
      </div>
      <p className="text-text-3 m-0 text-sm leading-[1.65]">{author.bio}</p>
      <div className="flex gap-2">
        <a href={links.github} className={linkClass}>
          <GithubIcon />
          GitHub
        </a>
        <a href={links.email} className={linkClass}>
          <Mail size={16} aria-hidden />
          Email
        </a>
      </div>
    </section>
  );
}
