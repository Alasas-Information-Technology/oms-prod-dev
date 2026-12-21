"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";

interface LinkInfo {
  roundName: string;
  vendorName: string;
  closesAt: string;
  maskedEmail: string;
  locked: boolean;
}

const apiBase = () =>
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");

export default function VendorIntakeLinkPage() {
  const { token } = useParams<{ token: string }>();
  const [info, setInfo] = useState<LinkInfo | null>(null);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"loading" | "request" | "verify" | "done">("loading");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${apiBase()}/intake/link/${encodeURIComponent(token)}`, { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) throw new Error("This intake link is not valid or has expired.");
        const json = await res.json();
        return (json.data ?? json) as LinkInfo;
      })
      .then((data) => {
        if (!active) return;
        setInfo(data);
        setStep("request");
      })
      .catch((err: Error) => {
        if (!active) return;
        setError(err.message);
        setStep("request");
      });
    return () => {
      active = false;
    };
  }, [token]);

  const sendCode = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${apiBase()}/intake/link/${encodeURIComponent(token)}/code`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error?.message || "Could not send code. Try again later.");
      }
      setStep("verify");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not send code.");
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${apiBase()}/intake/link/${encodeURIComponent(token)}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ code: code.trim() }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error?.message || "That code is invalid or expired.");
      }
      setStep("done");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">Employee intake</h1>
        {info && (
          <p className="text-sm text-muted-foreground">
            <bdi>{info.roundName}</bdi> · <bdi>{info.vendorName}</bdi>
          </p>
        )}
      </header>

      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {step === "loading" && <p className="text-sm text-muted-foreground">Checking link…</p>}

      {step === "request" && info && (
        <section className="space-y-4 rounded-md border border-border p-4">
          <p className="text-sm">
            Closes: <strong>{String(info.closesAt).slice(0, 10)}</strong>
          </p>
          <p className="text-sm">
            We will send a 6-digit verification code to <bdi>{info.maskedEmail}</bdi>.
          </p>
          <Button type="button" disabled={busy || info.locked} onClick={sendCode} className="min-h-12 w-full text-secondary">
            {info.locked ? "Link locked — try again after 30 minutes" : "Send me a code"}
          </Button>
        </section>
      )}

      {step === "verify" && (
        <form onSubmit={verifyCode} className="space-y-4 rounded-md border border-border p-4">
          <div className="space-y-1.5">
            <label htmlFor="otp-code" className="text-sm font-medium">
              Enter 6-digit code
            </label>
            <input
              id="otp-code"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="min-h-12 w-full rounded-md border border-[var(--field-border,#8F8A80)] bg-background px-3 text-center text-lg tracking-widest"
            />
          </div>
          <Button type="submit" disabled={busy || code.trim().length !== 6} className="min-h-12 w-full text-secondary">
            Verify and continue
          </Button>
        </form>
      )}

      {step === "done" && (
        <section role="status" className="space-y-2 rounded-md border border-border p-4 text-sm">
          <p className="font-medium">Verified.</p>
          <p className="text-muted-foreground">
            Your secure intake session is active. You can now download the Excel template, upload employee records, and attach documents.
          </p>
        </section>
      )}
    </main>
  );
}
