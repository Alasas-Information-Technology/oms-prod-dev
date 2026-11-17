"use client";

import { useState } from "react";
import type { ProcessingTraceItem } from "../processing-trace";

export function UnitTraceDevTool() {
  const [items, setItems] = useState<ProcessingTraceItem[]>([
    { text: "Reading your need across all seven routes", delay: 0 },
    {
      text: "If eight routes are being checked, there is probably a glitch — discard and rerun",
      delay: 400,
    },
    { text: "Each step is now proven, the total is proportioned across pathways", delay: 800 },
    { text: "Wiring things together so the workflow just works", delay: 1200 },
    { text: "Ready to recommend", delay: 1600 },
  ]);

  return (
    <div className="space-y-3">
      <pre className="rounded-lg bg-muted/40 p-4 text-left text-xs font-mono text-muted-foreground">
        {JSON.stringify(items, null, 2)}
      </pre>
      <p className="text-xs text-muted-foreground/50">
        Dev-only: this mirrors the trace shape passed to ProcessingTrace in the advice loading
        screen.
      </p>
    </div>
  );
}
