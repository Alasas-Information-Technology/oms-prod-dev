"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  Layers,
  ExternalLink,
  Inbox,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HubGroup, HubInstanceRow } from "@/lib/approval/types";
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

  const parentCode = group.parent?.code || "REQ";
  const parentLink = `/app/requests/${group.parent?.id}`;
  const waitingForMe = group.waitingForMe || 0;
  const totalLines = group.totalLines || group.items.length;

  return (
    <div className="flex flex-col rounded-lg border border-border bg-card shadow-xs overflow-hidden transition-all">
      {/* Group Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-muted/40 border-b border-border/80">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center justify-center w-8 h-8 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
            aria-label={isOpen ? "Collapse group" : "Expand group"}
          >
            {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          <div className="flex items-center gap-2">
            <Link
              href={parentLink}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-primary/10 text-primary hover:bg-primary/15 transition-colors border border-primary/20"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{parentCode}</span>
            </Link>

            {group.title && (
              <span className="text-xs font-semibold text-foreground truncate max-w-sm">
                {group.title}
              </span>
            )}
          </div>

          {/* Lines waiting badge */}
          {waitingForMe > 0 ? (
            <Badge
              variant="outline"
              className="text-xs px-2.5 py-0.5 font-semibold bg-primary/10 text-primary border-primary/30 flex items-center gap-1"
            >
              <Inbox className="h-3 w-3" />
              <span>{waitingForMe} of {totalLines} lines waiting for you</span>
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-xs px-2 py-0.5 font-medium text-muted-foreground">
              {totalLines} {totalLines === 1 ? "line" : "lines"}
            </Badge>
          )}
        </div>

        {/* Right side link to parent request */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
          >
            <Link href={parentLink}>
              <span>Open request</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Group Children Lines */}
      {isOpen && (
        <div className="flex flex-col gap-2 p-3 bg-background/50">
          {(group.items || (group as any).lines || []).map((line: HubInstanceRow) => (
            <HubRowCard
              key={line.instanceId}
              item={line}
              selected={Boolean(line.myTask && selectedTaskIds.includes(line.myTask.taskId))}
              onToggleSelect={onToggleSelect}
              showCheckbox={showCheckbox}
            />
          ))}
        </div>
      )}
    </div>
  );
}
