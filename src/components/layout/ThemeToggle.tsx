"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

// 서버 렌더링 시점에는 테마를 모른다. 아이콘은 CSS(.dark)로 바꿔서 깜빡임과 hydration 불일치를 피한다.
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      aria-label="테마 전환"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="border-border bg-surface text-text-2 flex size-11 items-center justify-center rounded-control border"
    >
      <Sun size={18} aria-hidden className="hidden dark:block" />
      <Moon size={18} aria-hidden className="block dark:hidden" />
    </button>
  );
}
