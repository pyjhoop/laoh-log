import type { LucideIcon } from "lucide-react";

/** 사이드바 위젯 제목: 강조색 아이콘 + 굵은 14px 글자 + 아래 구분선. */
export function WidgetTitle({
  icon: Icon,
  children,
  className = "",
}: {
  icon: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h2
      className={`border-border m-0 flex items-center gap-2 border-b px-2 pb-3 text-sm font-bold ${className}`}
    >
      <Icon size={16} aria-hidden className="text-accent-text shrink-0" />
      {children}
    </h2>
  );
}
