"use client";

import { Gauge, Info } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface RateLimitPolicy {
  endpoint: string;
  category: string;
  limit: number;
  windowMinutes: number;
  burstAllowance: number;
  status: "ACTIVE" | "STRICT";
}

const GATEWAY_RATE_LIMITS: RateLimitPolicy[] = [
  { endpoint: "/api/auth/login", category: "Authentication", limit: 10, windowMinutes: 5, burstAllowance: 3, status: "STRICT" },
  { endpoint: "/api/auth/refresh", category: "Token cycle", limit: 30, windowMinutes: 5, burstAllowance: 5, status: "ACTIVE" },
  { endpoint: "/api/auth/logout", category: "Session termination", limit: 60, windowMinutes: 5, burstAllowance: 10, status: "ACTIVE" },
  { endpoint: "/api/internal/security/*", category: "Security & audit", limit: 100, windowMinutes: 5, burstAllowance: 20, status: "ACTIVE" },
  { endpoint: "/api/authorization/*", category: "IAM & admin", limit: 50, windowMinutes: 5, burstAllowance: 10, status: "ACTIVE" },
  { endpoint: "/api/organization/*", category: "Master data", limit: 80, windowMinutes: 5, burstAllowance: 15, status: "ACTIVE" },
];

export function RateLimitingCard() {
  return (
    <Card className="rounded-xl border border-border bg-card shadow-none">
      <CardHeader className="pb-4 border-b border-border/50">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="size-8 shrink-0 rounded-lg bg-muted text-foreground flex items-center justify-center">
              <Gauge className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold font-display">
                API rate limits
              </CardTitle>
              <CardDescription className="text-xs">
                Reference baseline thresholds enforced at the API gateway.
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="text-xs font-medium bg-muted text-muted-foreground border-border">
            Read-only · Managed in gateway config
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-6 space-y-4">
        <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
          <Info className="size-4 shrink-0 mt-0.5 text-muted-foreground" aria-hidden="true" />
          <p className="leading-relaxed">
            Rate limiting is managed in the API gateway configuration and cannot be modified from this page. Contact platform operations to request threshold changes.
          </p>
        </div>

        <div className="rounded-lg border border-border overflow-x-auto bg-card">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border bg-muted/40 hover:bg-muted/40">
                <TableHead className="text-xs font-semibold text-muted-foreground py-3 pl-4">Protected endpoint</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground py-3">Category</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground py-3">Threshold</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground py-3">Window</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground py-3 text-right pr-4">Mode</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {GATEWAY_RATE_LIMITS.map((item) => (
                <TableRow key={item.endpoint} className="hover:bg-muted/30 transition-colors border-b border-border/60 last:border-b-0">
                  <TableCell className="text-xs font-mono font-medium text-foreground pl-4 py-3">
                    {item.endpoint}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground py-3">
                    {item.category}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground py-3 tabular-nums">
                    <span className="font-semibold text-foreground">{item.limit}</span> reqs (+{item.burstAllowance} burst)
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground py-3 tabular-nums">
                    {item.windowMinutes} min
                  </TableCell>
                  <TableCell className="text-right pr-4 py-3">
                    <Badge
                      variant="outline"
                      className={
                        item.status === "STRICT"
                          ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 text-xs"
                          : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-xs"
                      }
                    >
                      {item.status === "STRICT" ? "Strict" : "Standard"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
