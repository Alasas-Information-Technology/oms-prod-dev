import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface SettingsPageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export function SettingsPagination({ meta, count, loading, onPageChange }: {
  meta: SettingsPageMeta;
  count: number;
  loading?: boolean;
  onPageChange: (page: number) => void;
}) {
  const { page, pageSize, total, totalPages } = meta;
  if (!total && page === 1) return null;
  const from = (page - 1) * pageSize + 1;

  return (
    <nav aria-label="Results pagination" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs">
      <span aria-live="polite" className="text-muted-foreground tabular-nums">
        {count ? `${from.toLocaleString()}–${(from + count - 1).toLocaleString()} of ${total.toLocaleString()}` : "No results on this page"}
      </span>
      <div className="flex flex-wrap items-center gap-1">
        <Button type="button" size="sm" variant="ghost" disabled={loading || page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft aria-hidden="true" />Previous
        </Button>
        <span className="px-1 tabular-nums">Page {page.toLocaleString()} of {totalPages.toLocaleString()}</span>
        <Button type="button" size="sm" variant="ghost" disabled={loading || page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next<ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
