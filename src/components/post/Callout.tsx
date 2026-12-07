import { Info } from "lucide-react";
import type { ReactNode } from "react";

/** Notion callout. 디자인은 아이콘 하나(info)와 accent-soft 배경만 쓴다(이모지 사용 안 함). */
export function Callout({ children }: { children?: ReactNode }) {
  return (
    <div className="bg-accent-soft my-5 flex gap-3.5 rounded-xl px-[22px] py-5 text-base leading-[1.7]">
      <Info size={20} aria-hidden className="text-accent-text mt-1 shrink-0" />
      <div className="min-w-0 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">{children}</div>
    </div>
  );
}
