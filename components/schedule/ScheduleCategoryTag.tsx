
import { SCHEDULE_CATEGORIES, type ScheduleCategory } from "@/lib/schedule";

type Props = { category: ScheduleCategory; compact?: boolean };

export function ScheduleCategoryTag({ category, compact = false }: Props) {
  const config = SCHEDULE_CATEGORIES.find((item) => item.value === category)!;
  return (
    <span className={`inline-flex w-fit items-center gap-1.5 rounded-full font-semibold ${config.background} ${config.text} ${compact ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-xs"}`}>
      <span className={`size-1.5 rounded-full ${config.dot}`} />
      {config.shortLabel}
    </span>
  );
}
