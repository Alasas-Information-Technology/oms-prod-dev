"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
export default function InvitationPage() {
  const token = useRef(""),
    [password, setPassword] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false);
  useEffect(() => {
    token.current =
      new URLSearchParams(location.hash.slice(1)).get("token") ?? "";
    history.replaceState(null, "", location.pathname);
  }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch("/api/authorization/invitations/accept", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: token.current, password }),
      });
      if (!r.ok) {
        setMessage(
          "This invitation could not be accepted. Check your password or ask HR for a new invitation.",
        );
        return;
      }
      token.current = "";
      setPassword("");
      setDone(true);
    } catch {
      setMessage("Could not connect. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-md p-8 space-y-4">
      <h1 className="text-2xl font-semibold">Activate your account</h1>
      {done ? (
        <>
          <p>Your password is set. You can now sign in with your work email.</p>
          <Link href="/login">Sign in</Link>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            New password
            <input
              className="block border rounded p-2 w-full"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <p className="text-sm">
            Use at least 8 characters with uppercase and lowercase letters, a
            number and a symbol.
          </p>
          <button
            className="rounded bg-slate-900 text-white p-2"
            disabled={busy}
          >
            {busy ? "Activating…" : "Set password"}
          </button>
        </form>
      )}
      {message && <p role="alert">{message}</p>}
    </main>
  );
}
