"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Lock, Mail } from "lucide-react";
import { VendorIntakeShell } from "@/components/intake/VendorIntakeShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface LinkInfo {
  roundName: string;
  vendorName: string;
  closesAt: string;
  maskedEmail: string;
  locked: boolean;
}

export default function VendorIntakeSignInPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();

  const [info, setInfo] = useState<LinkInfo | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [loading, setLoading] = useState(true);
  const [codeSent, setCodeSent] = useState(false);
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [resendIn, setResendIn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const res = await fetch(`/api/intake/link/${encodeURIComponent(token)}`);
        if (!res.ok) {
          if (!cancelled) setInvalid(true);
          return;
        }
        const data = (await res.json()) as LinkInfo;
        if (!cancelled) setInfo(data);
      } catch {
        if (!cancelled) setInvalid(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const sendCode = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/intake/link/${encodeURIComponent(token)}/code`, { method: "POST" });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        setError(j?.error?.message || j?.message || "Could not send code. Try again shortly.");
        return;
      }
      setCodeSent(true);
      setResendIn(45);
      setTimeout(() => refs.current[0]?.focus(), 50);
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  };

  const handleDigit = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[idx] = "";
      setDigits(next);
      return;
    }
    if (clean.length > 1) {
      const next = [...digits];
      for (let i = 0; i < 6 && idx + i < 6; i++) {
        if (clean[i]) next[idx + i] = clean[i];
      }
      setDigits(next);
      const focusIdx = Math.min(5, idx + clean.length);
      refs.current[focusIdx]?.focus();
      return;
    }
    const next = [...digits];
    next[idx] = clean[0];
    setDigits(next);
    if (idx < 5) refs.current[idx + 1]?.focus();
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join("");
    if (code.length !== 6) {
      setError("Enter all 6 digits from your email.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/intake/link/${encodeURIComponent(token)}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        setError(j?.error?.message || j?.message || "That code is invalid or expired.");
        return;
      }
      router.push(`/intake/${encodeURIComponent(token)}/employees`);
    } catch {
      setError("Could not verify your code. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <VendorIntakeShell
      token={token}
      roundName={info?.roundName}
      vendorName={info?.vendorName}
      closesAt={info?.closesAt}
      showSignOut={false}
    >
      {loading ? (
        <Skeleton className="mx-auto h-64 max-w-md rounded-xl" />
      ) : invalid ? (
        <section className="mx-auto max-w-md space-y-3 rounded-xl border border-rose-200/80 bg-card p-6 text-center shadow-xs dark:border-rose-900/60">
          <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <Lock className="size-6" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-semibold font-display text-foreground">This link no longer works</h1>
          <p className="text-sm text-muted-foreground">
            This link has expired or been replaced. Ask DIEZ HR for a new one.
          </p>
        </section>
      ) : info?.locked ? (
        <section className="mx-auto max-w-md space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-6 text-center shadow-xs">
          <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
            <Lock className="size-6" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-semibold font-display text-foreground">Too many tries</h1>
          <p className="text-sm text-muted-foreground">
            This link is locked for 30 minutes — please try again later.
          </p>
        </section>
      ) : (
        <section className="mx-auto max-w-md space-y-5 rounded-xl border border-border/70 bg-card p-6 shadow-xs">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary dark:bg-primary/15 dark:text-primary">
              <Mail className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h1 className="text-xl font-semibold font-display text-foreground">Sign in with an email code</h1>
              <p className="text-sm text-muted-foreground">
                We&rsquo;ll email a 6-digit code to <strong className="text-foreground"><bdi>{info?.maskedEmail}</bdi></strong>.
              </p>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {!codeSent ? (
            <Button
              type="button"
              className="h-11 w-full rounded-lg bg-secondary font-semibold text-white hover:bg-secondary/90"
              disabled={busy}
              onClick={() => void sendCode()}
            >
              <Mail className="size-4" aria-hidden="true" />
              Send verification code
            </Button>
          ) : (
            <form onSubmit={verify} className="space-y-4">
              <div className="flex justify-between gap-2" role="group" aria-label="6-digit verification code">
                {digits.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => { refs.current[i] = el; }}
                    inputMode="numeric"
                    maxLength={6}
                    value={d}
                    aria-label={`Digit ${i + 1}`}
                    onChange={(e) => handleDigit(i, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Backspace" && !digits[i] && i > 0) {
                        refs.current[i - 1]?.focus();
                      }
                    }}
                    className="h-14 w-11 rounded-md border border-input bg-background text-center text-xl font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-12"
                  />
                ))}
              </div>
              <Button type="submit" className="min-h-12 w-full text-secondary" disabled={busy}>
                Continue
              </Button>
              <div className="text-center text-xs text-muted-foreground">
                {resendIn > 0 ? (
                  <span>Resend in 0:{String(resendIn).padStart(2, "0")}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void sendCode()}
                    className="font-medium text-secondary underline underline-offset-4 dark:text-primary"
                  >
                    Send a new code
                  </button>
                )}
              </div>
            </form>
          )}
        </section>
      )}
    </VendorIntakeShell>
  );
}
