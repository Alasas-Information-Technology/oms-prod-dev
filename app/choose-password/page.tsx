"use client";
import { useState } from "react";
import { PasswordFields, clearSecrets } from "@/components/auth/PasswordFields";
import { Button } from "@/components/ui/button";
import { choosePassword, failure } from "@/lib/api/vendors";

export default function ChoosePassword() {
  const [error, show] = useState(""),
    [saving, busy] = useState(false);
  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Choose your password</h1>
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          busy(true);
          try {
            await choosePassword(String(new FormData(form).get("password")));
            window.location.replace("/login");
          } catch (err) {
            show(failure(err));
          } finally {
            clearSecrets(form);
            busy(false);
          }
        }}
      >
        <PasswordFields temporary={false} />
        {error && <p role="alert">{error}</p>}
        <Button disabled={saving} className="min-h-12 text-secondary">
          Save password
        </Button>
      </form>
    </main>
  );
}
