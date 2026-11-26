"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { HubGroup } from "@/lib/approval/types";
import { HubRowCard } from "./HubRowCard";
import { cn } from "@/lib/utils";

interface HubGroupCardProps {
  group: HubGroup;
  selectedTaskIds: string[];
  onToggleSelect?: (taskId: string) => void;
  showCheckbox?: boolean;
}

export function HubGroupCard({
  group,
  selectedTaskIds,
  onToggleSelect,
  showCheckbox = false,
}: HubGroupCardProps) {
  const [isOpen, setIsOpen] = useState(true);

  const first = group.items[0];
  const parentLink = first?.parent?.type === "REQUISITION" ? `/app/requests/${first.parent.id}` : first?.link;
  const label = group.parent.code || group.title || first?.title;
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/45 px-4 py-2">
        <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="flex min-h-9 min-w-0 items-center gap-2 text-left text-sm font-semibold">
          <ChevronDown className={cn("size-4 shrink-0 motion-safe:transition-transform", !isOpen && "-rotate-90")} />
          <span className="break-words">{label}</span>
          <span className="text-xs font-normal text-muted-foreground">{group.totalLines} {group.totalLines === 1 ? "line" : "lines"}</span>
        </button>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {group.waitingForMe > 0 && <span className="text-muted-foreground">{group.waitingForMe} awaiting you</span>}
          {parentLink && <Link href={parentLink} className="font-medium hover:underline">Open request</Link>}
        </div>
      </div>
      {isOpen && <div className="divide-y divide-border border-t border-border">
        {group.items.map(line => <HubRowCard key={line.instanceId} grouped item={line} selected={Boolean(line.myTask && selectedTaskIds.includes(line.myTask.taskId))} onToggleSelect={onToggleSelect} showCheckbox={showCheckbox} />)}
      </div>}
    </section>
  );
}
