"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { hrEmailApi, type HrLogRow } from "@/lib/api/email";

function statusTone(status: string): "success" | "danger" | "warning" | "neutral" {
  if (status === "SENT") return "success";
  if (status === "FAILED") return "danger";
  if (status === "QUEUED") return "warning";
  return "neutral";
}

function formatDubaiTime(iso: string): string {
  try {
    return `${new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dubai",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(iso))} (Dubai)`;
  } catch {
    return iso;
  }
}

function HrEmailsLogInner() {
  const searchParams = useSearchParams();
  const [rows, setRows] = React.useState<HrLogRow[]>([]);
  const [status, setStatus] = React.useState(searchParams.get("status") || "ALL");
  const [recipientInput, setRecipientInput] = React.useState("");
  const [recipientQuery, setRecipientQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Debounce exact-email search so we don't fire a request per keystroke.
  React.useEffect(() => {
    const t = setTimeout(() => setRecipientQuery(recipientInput.trim()), 300);
    return () => clearTimeout(t);
  }, [recipientInput]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(
        await hrEmailApi.listLog({
          status: status === "ALL" ? undefined : status,
          recipient: recipientQuery || undefined,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load sent log.");
    } finally {
      setLoading(false);
    }
  }, [status, recipientQuery]);

  React.useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const hasFilters = status !== "ALL" || Boolean(recipientInput.trim());

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-56">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger size="lg" aria-label="Filter by status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              <SelectItem value="SENT">Sent</SelectItem>
              <SelectItem value="QUEUED">Waiting to send</SelectItem>
              <SelectItem value="FAILED">Couldn&apos;t be delivered</SelectItem>
              <SelectItem value="SKIPPED_DISABLED">Not sent: switched off</SelectItem>
              <SelectItem value="CANCELLED">Stopped</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-72">
          <Input
            type="text"
            inputSize="lg"
            aria-label="Search by exact email address"
            placeholder="Exact email address"
            value={recipientInput}
            onChange={(e) => setRecipientInput(e.target.value)}
          />
        </div>

        <Button variant="outline" size="lg" className="text-sm" onClick={() => void load()}>
          Refresh
        </Button>

        {hasFilters && (
          <Button
            variant="ghost"
            size="lg"
            className="text-sm text-muted-foreground"
            onClick={() => {
              setStatus("ALL");
              setRecipientInput("");
              setRecipientQuery("");
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription className="flex w-full flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={() => void load()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {loading ? (
        <div className="space-y-2" aria-busy="true" aria-label="Loading sent log">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      ) : rows.length === 0 ? (
        <Card className="text-sm text-muted-foreground">
          {hasFilters ? "No emails match these filters." : "No emails have been sent yet."}
        </Card>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <Table scrollLabel="Sent email log">
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Email</TableHead>
                <TableHead scope="col">To</TableHead>
                <TableHead scope="col">Language</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col">When (Dubai)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.messageId}>
                  <TableCell className="whitespace-normal break-words font-medium text-foreground">
                    {r.templateName}
                  </TableCell>
                  <TableCell className="whitespace-normal break-all text-muted-foreground">
                    {r.recipientMasked}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {r.language === "ar" ? "Arabic" : "English"}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <Badge tone={statusTone(r.status)}>{r.statusLabel}</Badge>
                    {r.errorText && (
                      <div className="mt-1 break-words text-xs text-muted-foreground">
                        {r.errorText}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {formatDubaiTime(r.sentAt || r.queuedAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}

export default function HrEmailsLogPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-2" aria-busy="true">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      }
    >
      <HrEmailsLogInner />
    </React.Suspense>
  );
}
