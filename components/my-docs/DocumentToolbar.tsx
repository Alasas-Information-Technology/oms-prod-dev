
"use client";

import { Filter, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

type Props = {
  search: string;
  onSearchChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  categories: string[];
};

export function DocumentToolbar({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  categories,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-0 flex-1 sm:min-w-56">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />

        <Input
          value={search}
          onChange={(event) =>
            onSearchChange(event.target.value)
          }
          placeholder="Search documents..."
          aria-label="Search documents"
          className="h-10 pl-9"
        />
      </div>

      <div className="relative flex items-center">
        <Filter className="pointer-events-none absolute left-3 size-4 text-slate-500" />

        <select
          aria-label="Filter by document type"
          value={category}
          onChange={(event) =>
            onCategoryChange(event.target.value)
          }
          className="h-10 max-w-60 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-300"
        >
          <option value="all">All Document Types</option>

          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
