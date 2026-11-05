"use client";

import {
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Link2Off,
  LockKeyhole,
  UserRoundX,
} from "lucide-react";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import type {
  ResourceState,
} from "@/lib/self-service/client";

export function EssCard({
  title,
  subtitle,
  children,
  href,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  href?: string;
  className?: string;
}) {
  return (
    <Card
      className={`rounded-xl border border-border/75 bg-card p-5 shadow-xs sm:p-6 ${className}`}
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[15px] font-bold text-foreground">
            {title}
          </h2>

          {subtitle && (
            <p className="mt-1 text-xs text-muted-foreground">
              {subtitle}
            </p>
          )}
        </div>

        {href && (
          <Link
            href={href}
            aria-label={`Open ${title}`}
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-primary"
          >
            <ArrowRight
              aria-hidden
              className="size-4"
            />
          </Link>
        )}
      </div>

      {children}
    </Card>
  );
}

export function EssResource({
  state,
  retry,
  label = "this section",
}: {
  state: ResourceState<unknown>;
  retry: () => void;
  label?: string;
}) {
  if (state.status === "ready") {
    return null;
  }

  if (state.status === "loading") {
    return (
      <div
        role="status"
        className="space-y-3 animate-pulse"
      >
        <div className="h-5 w-1/3 rounded bg-muted" />
        <div className="h-16 rounded-lg bg-muted/70" />
      </div>
    );
  }

  const description =
    state.status === "not_connected"
      ? `The ${label} service is not connected yet.`
      : state.status === "not_linked"
      ? "Your account isn't linked to an employee record. Contact HR."
      : state.status === "forbidden"
      ? "You don't have access to this information."
      : state.message;

  const Icon =
    state.status === "not_connected"
      ? Link2Off
      : state.status === "not_linked"
      ? UserRoundX
      : state.status === "forbidden"
      ? LockKeyhole
      : AlertTriangle;

  return (
    <div
      role="status"
      className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-border bg-muted/30 p-4"
    >
      <Icon
        aria-hidden
        className="size-5 text-muted-foreground"
      />

      <p className="text-sm text-muted-foreground">
        {description}
      </p>

      {state.status !== "forbidden" && (
        <Button
          size="sm"
          variant="outline"
          onClick={retry}
        >
          <RefreshCw
            aria-hidden
            className="size-3.5"
          />
          Retry
        </Button>
      )}
    </div>
  );
}

export function SectionHeading({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div>
      <h2 className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
        {title}
      </h2>

      {description && (
        <p className="mt-1 text-sm text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}

export function Detail({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-muted-foreground">
        {label}
      </dt>

      <dd className="mt-1 break-words text-sm font-semibold text-foreground">
        {value || "Not provided"}
      </dd>
    </div>
  );
}