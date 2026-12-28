"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { policy } from "@/lib/api/vendors";
import { Input } from "@/components/ui/input";

export function PasswordFields({ temporary = true }: { temporary?: boolean }) {
  const rules = useQuery({
    queryKey: ["password-policy"],
    queryFn: policy,
    retry: false,
  });
  const [passed, set] = useState<boolean[]>([]);
  const label = temporary ? "Temporary password" : "New password";
  function validate(form: HTMLFormElement) {
    const first = form.elements.namedItem("password") as HTMLInputElement;
    const repeat = form.elements.namedItem("repeat") as HTMLInputElement;
    const checks =
      rules.data?.map((rule) => {
        try {
          return new RegExp(rule.pattern, "u").test(first.value);
        } catch {
          return false;
        }
      }) ?? [];
    set(checks);
    first.setCustomValidity(
      checks.length && checks.every(Boolean)
        ? ""
        : "Meet all password requirements.",
    );
    repeat.setCustomValidity(
      first.value === repeat.value ? "" : "Passwords must match.",
    );
  }
  return (
    <fieldset
      className="grid gap-3"
      onInput={(e) => validate(e.currentTarget.form!)}
    >
      <label>
        {label}
        <Input
          required
          className="min-h-11"
          name="password"
          type="password"
          autoComplete="new-password"
        />
      </label>
      <label>
        Repeat {label.toLowerCase()}
        <Input
          required
          className="min-h-11"
          name="repeat"
          type="password"
          autoComplete="new-password"
        />
      </label>
      <ul aria-live="polite">
        {rules.data?.map((rule, i) => (
          <li key={i}>
            {passed[i] ? "Met" : "Required"} · {rule.text}
          </li>
        ))}
      </ul>
      {!rules.data?.length && (
        <p role="status">
          {rules.isLoading
            ? "Loading password requirements…"
            : "Password requirements unavailable."}
        </p>
      )}
    </fieldset>
  );
}
export function clearSecrets(form: HTMLFormElement) {
  for (const field of form.querySelectorAll<HTMLInputElement>(
    'input[type="password"]',
  )) {
    field.value = "";
    field.setCustomValidity("");
  }
}
