import { Search } from "lucide-react";

type Props = { value: string; onChange: (value: string) => void };

export function SearchInput({ value, onChange }: Props) {
  return (
    <section aria-label="검색" className="bg-surface border-border rounded-card border p-4">
      <label className="relative block">
        <span className="sr-only">글 검색</span>
        <Search
          size={18}
          aria-hidden
          className="text-muted pointer-events-none absolute top-[13px] left-3.5"
        />
        <input
          type="search"
          value={value}
          placeholder="제목, 내용 검색"
          onChange={(e) => onChange(e.target.value)}
          className="border-border-strong bg-surface text-text rounded-control focus-visible:outline-accent-text h-11 w-full border pr-3.5 pl-[42px] text-[15px]"
        />
      </label>
    </section>
  );
}
