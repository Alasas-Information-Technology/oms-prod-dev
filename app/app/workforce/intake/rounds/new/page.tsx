"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronDown, ChevronUp, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api/axios";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { IntakeVendorPicker } from "@/components/intake/IntakeVendorPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  formatIntakeDateDubai,
  formatRelativeDaysDubai,
  INTAKE_TERMS,
} from "@/lib/intake/labels";

function defaultCloseDate(): string {
  const d = new Date(Date.now() + 14 * 86_400_000);
  return d.toISOString().slice(0, 10);
}

const DEFAULT_MESSAGE =
  "Please add every person you currently have working at DIEZ, along with clear copies of their required documents, before the closing date. Contact DIEZ HR if you need any help.";

const STEPS = [
  { id: 1, title: "Details" },
  { id: 2, title: "Vendors" },
  { id: 3, title: "Check and create" },
] as const;

export default function NewIntakeRoundPage() {
  const router = useRouter();
  const [step, setStep] = useState<number>(1);
  const [name, setName] = useState("");
  const [closesAt, setClosesAt] = useState(defaultCloseDate);
  const [instructions, setInstructions] = useState(DEFAULT_MESSAGE);
  const [retentionDays, setRetentionDays] = useState(90);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [vendorIds, setVendorIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const canProceedStep1 = name.trim().length > 0 && Boolean(closesAt);
  const closesIso = useMemo(() => (closesAt ? `${closesAt}T19:59:59.000Z` : ""), [closesAt]);

  const submit = async (sendLinks: boolean) => {
    if (!canProceedStep1) {
      setError(`Enter a ${INTAKE_TERMS.batch} name and closing date.`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const createRes = await api.post<{
        roundId: string;
        vendors?: Array<{ roundVendorId: string; vendorName: string; hasEmail?: boolean }>;
      }>("/intake/rounds", {
        name: name.trim(),
        closesAt: closesIso,
        instructions: instructions.trim() || null,
        retentionDays: Number(retentionDays) || 90,
        vendorIds,
      });
      const roundId = createRes.data.roundId;

      if (sendLinks) {
        await api.post(`/intake/rounds/${encodeURIComponent(roundId)}/open`);
        const toSend = createRes.data.vendors ?? [];
        for (const v of toSend) {
          if (v.roundVendorId) {
            await api.post(`/intake/round-vendors/${encodeURIComponent(v.roundVendorId)}/send-link`);
          }
        }
        toast.success(`${INTAKE_TERMS.Batch} created and links sent to ${toSend.length} vendor(s).`);
      } else {
        toast.success(`Saved "${name.trim()}" as a draft ${INTAKE_TERMS.batch}.`);
      }

      router.push(`/app/workforce/intake/rounds/${encodeURIComponent(roundId)}`);
    } catch {
      setError(`Could not create the intake ${INTAKE_TERMS.batch}. Check your details and try again.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: "Employee data collection", href: "/app/workforce/intake" },
            { label: "New batch" },
          ]}
        />
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">New batch</h1>
        <p className="text-sm text-muted-foreground">
          Set the details, pick the vendors to invite, and check everything before creating the batch.
        </p>
      </div>

      {/* Stepper */}
      <ol className="flex flex-wrap items-center gap-3 rounded-xl border border-border/70 bg-card p-3.5 shadow-xs sm:gap-6" aria-label="Progress">
        {STEPS.map((s) => {
          const active = step === s.id;
          const done = step > s.id;
          return (
            <li key={s.id} className="flex items-center gap-2.5">
              <span
                className={`inline-flex size-8 items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                  done
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : active
                      ? "bg-secondary text-white dark:bg-primary dark:text-secondary"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {done ? <Check className="size-4" aria-hidden="true" /> : s.id}
              </span>
              <span className={`text-sm ${active ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                {s.title}
              </span>
            </li>
          );
        })}
      </ol>

      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Step 1: Details */}
      {step === 1 && (
        <section className="space-y-5 rounded-xl border border-border/70 bg-card p-5 shadow-xs sm:p-6">
          <div className="space-y-1.5">
            <Label htmlFor="round-name">Batch name</Label>
            <Input
              id="round-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Q1 2027 outsourced staff"
              className="min-h-11"
            />
          </div>

          <div className="space-y-1.5 sm:max-w-xs">
            <Label htmlFor="round-closes-at">Closing date</Label>
            <Input
              id="round-closes-at"
              type="date"
              value={closesAt}
              onChange={(e) => setClosesAt(e.target.value)}
              className="min-h-11"
            />
            {closesAt && (
              <p className="text-xs text-muted-foreground">
                {formatIntakeDateDubai(closesIso)} · {formatRelativeDaysDubai(closesIso)}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="round-message">Message to vendors</Label>
            <textarea
              id="round-message"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={4}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            />
            <p className="text-xs text-muted-foreground">
              Shown at the top of the vendor&rsquo;s page after they sign in.
            </p>
          </div>

          <div className="border-t border-border pt-3">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
              aria-expanded={showAdvanced}
            >
              Advanced
              {showAdvanced ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </button>
            {showAdvanced && (
              <div className="mt-3 space-y-1.5 sm:max-w-xs">
                <Label htmlFor="round-retention">Retention period (days after closing)</Label>
                <Input
                  id="round-retention"
                  type="number"
                  min={30}
                  max={365}
                  value={retentionDays}
                  onChange={(e) => setRetentionDays(Number(e.target.value))}
                  className="min-h-11"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Step 2: Vendors */}
      {step === 2 && (
        <section className="space-y-4 rounded-xl border border-border/70 bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold font-display text-foreground">Select vendors to invite</h2>
            <span className="rounded-full bg-secondary/10 px-3 py-1 text-xs font-semibold tabular-nums text-secondary dark:bg-primary/15 dark:text-primary">
              {vendorIds.length} selected
            </span>
          </div>
          <IntakeVendorPicker selectedIds={vendorIds} onChange={setVendorIds} />
        </section>
      )}

      {/* Step 3: Check and create */}
      {step === 3 && (
        <section className="space-y-4 rounded-xl border border-border/70 bg-card p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-semibold font-display text-foreground">Check and create</h2>
          <dl className="grid gap-3.5 text-sm sm:grid-cols-2">
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3.5">
              <dt className="text-xs font-medium text-muted-foreground">{INTAKE_TERMS.Batch} name</dt>
              <dd className="mt-1 font-semibold text-foreground"><bdi>{name}</bdi></dd>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3.5">
              <dt className="text-xs font-medium text-muted-foreground">Closing date</dt>
              <dd className="mt-1 font-semibold text-foreground">
                {formatIntakeDateDubai(closesIso)} ({formatRelativeDaysDubai(closesIso)})
              </dd>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3.5">
              <dt className="text-xs font-medium text-muted-foreground">Vendors invited</dt>
              <dd className="mt-1 text-lg font-bold tabular-nums text-secondary dark:text-primary">{vendorIds.length}</dd>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3.5">
              <dt className="text-xs font-medium text-muted-foreground">Retention</dt>
              <dd className="mt-1 font-semibold text-foreground tabular-nums">{retentionDays} days after closing</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-muted-foreground">Message to vendors</dt>
              <dd className="mt-1.5 whitespace-pre-wrap rounded-lg border border-border/60 bg-muted/20 p-3.5 text-foreground">
                {instructions || "No message set."}
              </dd>
            </div>
          </dl>
        </section>
      )}

      {/* Navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {step === 1 ? (
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/app/workforce/intake">Cancel</Link>
          </Button>
        ) : (
          <Button type="button" variant="outline" className="min-h-11" onClick={() => setStep(step - 1)}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back
          </Button>
        )}

        <div className="flex flex-wrap gap-2">
          {step < 3 ? (
            <Button
              type="button"
              className="min-h-11 text-secondary"
              disabled={step === 1 && !canProceedStep1}
              onClick={() => setStep(step + 1)}
            >
              Next
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                disabled={busy}
                onClick={() => void submit(false)}
              >
                Save as draft
              </Button>
              <Button
                type="button"
                className="min-h-11 text-secondary"
                disabled={busy || vendorIds.length === 0}
                onClick={() => void submit(true)}
              >
                Create and send links
              </Button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
