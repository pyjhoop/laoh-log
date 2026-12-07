import { Search } from "lucide-react";

type Props = { value: string; onChange: (value: string) => void };

export function SearchInput({ value, onChange }: Props) {
  return (
    <label className="relative block min-w-[220px] flex-[0_1_320px]">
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
        className="border-border-strong bg-surface text-text rounded-control h-11 w-full border pr-3.5 pl-[42px] text-[15px]"
      />
    </label>
  );
}
