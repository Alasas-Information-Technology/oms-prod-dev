"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Undo2,
  Clock,
  MessageSquare,
  Send,
  UserCheck,
  History,
  Layers,
} from "lucide-react";
import { InstanceTimelineEvent } from "@/lib/approval/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ApprovalTimelineProps {
  timeline: InstanceTimelineEvent[];
  currentRound?: number;
  className?: string;
}

function getEventIcon(type: string) {
  switch (type) {
    case "TASK_APPROVED":
      return <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
    case "TASK_REJECTED":
    case "INSTANCE_CANCELLED":
      return <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />;
    case "TASK_SENT_BACK":
      return <Undo2 className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
    case "SUBMITTED":
    case "RESUBMITTED":
      return <Send className="h-4 w-4 text-primary" />;
    case "COMMENTED":
      return <MessageSquare className="h-4 w-4 text-blue-500" />;
    case "TASK_REASSIGNED":
      return <UserCheck className="h-4 w-4 text-purple-500" />;
    default:
      return <Clock className="h-4 w-4 text-muted-foreground" />;
  }
}

export function ApprovalTimeline({
  timeline,
  currentRound = 1,
  className,
}: ApprovalTimelineProps) {
  const [showEarlierRounds, setShowEarlierRounds] = useState(false);

  if (!timeline || timeline.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-muted-foreground">
        No recorded approval timeline events.
      </div>
    );
  }

  const hasMultipleRounds = timeline.some((ev) => ev.round < currentRound);
  const displayEvents = showEarlierRounds
    ? timeline
    : timeline.filter((ev) => ev.round === currentRound);

  return (
    <div className={cn("space-y-4", className)}>
      {hasMultipleRounds && (
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <History className="h-4 w-4" />
            <span>Showing Round {currentRound} events</span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowEarlierRounds(!showEarlierRounds)}
            className="min-h-[44px] px-3.5 text-xs font-semibold cursor-pointer"
          >
            {showEarlierRounds ? "Show Current Round Only" : "Include Earlier Rounds"}
          </Button>
        </div>
      )}

      <div className="relative border-l-2 border-border/80 ml-3.5 space-y-5 py-2">
        {displayEvents.map((event, idx) => {
          const icon = getEventIcon(event.type);
          const date = new Date(event.at);
          const formattedDate = date.toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          });

          return (
            <div key={idx} className="relative pl-6 group">
              {/* Event bullet icon */}
              <div
                className="absolute -left-[13px] top-1 flex items-center justify-center size-6 rounded-full bg-card dark:bg-background border border-border shadow-xs"
                aria-hidden="true"
              >
                {icon}
              </div>

              <div className="flex flex-col gap-1 bg-card/60 p-3 rounded-md border border-border/60">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span className="font-semibold text-foreground">
                    {event.text}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {formattedDate}
                  </span>
                </div>

                {event.actor && (
                  <p className="text-[11px] text-muted-foreground">
                    Actor: <span className="font-medium text-foreground">{event.actor.name}</span>
                    {event.round && (
                      <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] bg-muted font-semibold">
                        Round {event.round}
                      </span>
                    )}
                  </p>
                )}

                {event.comment && (
                  <div className="mt-2 p-2.5 rounded bg-muted/40 border border-border/50 text-xs text-foreground/90 italic">
                    &ldquo;{event.comment}&rdquo;
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
