"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface ProcessingTraceItem {
  text: string;
  delay?: number;
}

export interface ProcessingTraceProps {
  className?: string;
  items?: ProcessingTraceItem[];
  accent?: string;
}

export function ProcessingTrace({
  className,
  items = [],
  accent = "currentColor",
}: ProcessingTraceProps) {
  return (
    <ul
      role="list"
      aria-label="Workflow progress"
      className={cn(
        "space-y-1.5 text-left text-sm text-muted-foreground",
        className,
      )}
    >
      {items.map((item, i) => (
        <li key={i}>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className={cn(
                "inline-block h-2 w-2 rounded-full bg-transparent ring-2 ring-inset ring-[var(--accent)] transition-all",
                "before:absolute before:-top-0.5 before:left-1/2 before:-translate-x-1/2 before:h-2 before:w-2 before:rounded-full before:bg-accent before:opacity-0 before:content-[\"\"]",
              )}
              style={{ "--accent": accent } as React.CSSProperties}
            />
            <motion.span
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 0.45, y: 0 }}
              transition={{
                opacity: { duration: 0.18, delay: item.delay ?? i * 0.16 },
                y: { duration: 0.2, delay: item.delay ?? i * 0.16 },
              }}
            >
              {item.text}
            </motion.span>
          </span>
        </li>
      ))}
    </ul>
  );
}
