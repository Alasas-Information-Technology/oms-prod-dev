import { cn } from "./utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("bg-gray-100 dark:bg-neutral-800/50 animate-pulse rounded-md", className)}
      {...props}
    />
  );
}

export { Skeleton };
