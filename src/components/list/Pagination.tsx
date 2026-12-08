import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = { page: number; totalPages: number; onGo: (page: number) => void };

const base = "rounded-control flex h-11 items-center justify-center border";
const idle = "border-border bg-surface text-text-2 enabled:hover:bg-soft";

export function Pagination({ page, totalPages, onGo }: Props) {
  return (
    <nav aria-label="페이지 이동" className="flex items-center justify-center gap-2 pt-4">
      <button
        type="button"
        aria-label="이전 페이지"
        disabled={page <= 1}
        onClick={() => onGo(page - 1)}
        className={`${base} ${idle} w-11 disabled:cursor-default disabled:opacity-40`}
      >
        <ChevronLeft size={18} aria-hidden />
      </button>
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => {
        const on = n === page;
        return (
          <button
            key={n}
            type="button"
            aria-label={`${n}페이지`}
            aria-current={on ? "page" : undefined}
            onClick={() => onGo(n)}
            className={`${base} min-w-11 px-1.5 text-[15px] ${
              on ? "border-accent bg-accent text-on-accent font-bold" : `${idle} font-medium`
            }`}
          >
            {n}
          </button>
        );
      })}
      <button
        type="button"
        aria-label="다음 페이지"
        disabled={page >= totalPages}
        onClick={() => onGo(page + 1)}
        className={`${base} ${idle} w-11 disabled:cursor-default disabled:opacity-40`}
      >
        <ChevronRight size={18} aria-hidden />
      </button>
    </nav>
  );
}
