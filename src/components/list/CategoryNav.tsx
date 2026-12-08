import { Folder, LayoutGrid } from "lucide-react";
import { WidgetTitle } from "@/components/common/WidgetTitle";

type Props = {
  categories: { name: string; count: number }[];
  active: string;
  onPick: (name: string) => void;
};

export function CategoryNav({ categories, active, onPick }: Props) {
  return (
    <nav
      aria-label="카테고리"
      className="bg-surface border-border rounded-card flex flex-col gap-0.5 border px-4 pt-5 pb-3.5"
    >
      <WidgetTitle icon={LayoutGrid} className="mb-2.5">
        카테고리
      </WidgetTitle>
      {categories.map((c) => {
        const on = c.name === active;
        return (
          <button
            key={c.name}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(c.name)}
            className={`rounded-control flex min-h-10 items-center gap-2.5 border-0 px-2 text-left text-[15px] ${
              on
                ? "bg-accent-soft text-accent-text font-bold"
                : "text-text-2 hover:bg-soft bg-transparent font-medium"
            }`}
          >
            <Folder size={16} aria-hidden className="shrink-0 opacity-80" />
            <span className="flex-1">{c.name}</span>
            <span className={`font-mono text-xs ${on ? "text-accent-text" : "text-muted"}`}>
              {c.count}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
