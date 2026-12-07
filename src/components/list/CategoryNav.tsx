type Props = {
  categories: { name: string; count: number }[];
  active: string;
  onPick: (name: string) => void;
};

export function CategoryNav({ categories, active, onPick }: Props) {
  return (
    <nav
      aria-label="카테고리"
      className="bg-surface border-border flex flex-col gap-1 rounded-card border p-4"
    >
      <h2 className="text-muted m-0 px-3 pt-1 pb-2.5 text-[13px] font-bold tracking-[0.04em]">
        카테고리
      </h2>
      {categories.map((c) => {
        const on = c.name === active;
        return (
          <button
            key={c.name}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(c.name)}
            className={`rounded-control flex min-h-11 items-center justify-between border-0 px-3 text-left text-[15px] ${
              on ? "bg-accent text-on-accent font-bold" : "text-text-2 hover:bg-soft font-medium"
            }`}
          >
            <span>{c.name}</span>
            <span className={`text-[13px] ${on ? "text-on-accent" : "text-muted"}`}>{c.count}</span>
          </button>
        );
      })}
    </nav>
  );
}
