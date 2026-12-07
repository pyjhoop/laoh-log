import Link from "next/link";
import { siteConfig } from "@/site.config";
import { Container } from "./Container";
import { ThemeToggle } from "./ThemeToggle";

function GithubIcon() {
  return (
    <svg
      width="20"
      height="20"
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

export function Header() {
  return (
    <header className="bg-surface border-border border-b">
      <Container className="flex h-18 items-center justify-between gap-4">
        <Link href="/" className="truncate text-[22px] font-extrabold tracking-[-0.02em]">
          {siteConfig.title}
        </Link>
        <nav
          aria-label="주 메뉴"
          className="flex items-center gap-1 text-[15px] font-medium sm:gap-2"
        >
          <Link href="/" className="text-text rounded-control px-3.5 py-3">
            글
          </Link>
          <Link href="/#about" className="text-text-3 rounded-control px-3.5 py-3">
            About
          </Link>
          <a
            href={siteConfig.links.github}
            aria-label="GitHub"
            className="text-text-3 rounded-control flex size-11 items-center justify-center"
          >
            <GithubIcon />
          </a>
          <ThemeToggle />
        </nav>
      </Container>
    </header>
  );
}
