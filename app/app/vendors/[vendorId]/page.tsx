"use client";
import { Clock3 } from "lucide-react";
import { vendorDate } from "../vendorDates";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  ContactRound,
  FileCheck2,
  Pencil,
  CircleAlert,
} from "lucide-react";
import { Accreditation, VendorStatus } from "../VendorStatus";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Accounts } from "../Accounts";
import { Documents, Departments } from "../RecordTabs";
import { record, historyRows } from "@/lib/api/vendors";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Compliance } from "../Compliance";
import { ModuleTabs } from "@/components/ui/ModuleTabs";
import { usePermission } from "@/hooks/usePermission";
import { VendorForm, fields } from "../VendorForm";
import type { VendorRecord } from "@/lib/vendor-portal/types";

function Action({
  vendor,
  stateOnly = false,
}: {
  vendor: VendorRecord;
  stateOnly?: boolean;
}) {
  const [open, set] = useState(false),
    [dirty, mark] = useState(false);
  const client = useQueryClient();
  const label = stateOnly
    ? vendor.isActive
      ? "Deactivate"
      : "Reactivate"
    : "Edit";
  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        if (value || !dirty || confirm("Discard unsaved changes?")) {
          mark(false);
          set(value);
        }
      }}
    >
      <SheetTrigger asChild>
        <Button
          size="sm"
          variant={stateOnly ? "outline" : "default"}
          className="max-md:min-h-11"
        >
          {!stateOnly && <Pencil aria-hidden />}
          {label}
        </Button>
      </SheetTrigger>
      <SheetContent className="overflow-y-auto p-4">
        <SheetTitle>{label} vendor</SheetTitle>
        <VendorForm
          vendor={vendor}
          stateOnly={stateOnly}
          dirty={() => mark(true)}
          done={() => {
            set(false);
            mark(false);
            void client.invalidateQueries({ queryKey: ["vendors"] });
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
function History({ id }: { id: string }) {
  const result = useQuery({
    queryKey: ["vendors", id, "history"],
    queryFn: () => historyRows(id),
  });
  if (result.isPending)
    return (
      <p role="status" className="p-5">
        Loading history…
      </p>
    );
  if (result.isError)
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 p-5">
        Could not load history.
        <Button variant="outline" onClick={() => result.refetch()}>
          Try again
        </Button>
      </div>
    );
  if (!result.data.length)
    return (
      <p
        role="status"
        className="px-4 py-8 text-center text-sm text-muted-foreground"
      >
        No changes recorded yet.
      </p>
    );
  return (
    <div className="px-4 py-3 sm:px-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Clock3
          aria-hidden
          className="size-4 text-secondary dark:text-primary"
        />
        Change history
      </h2>
      <ol className="ms-1 mt-3 border-s border-primary/40 text-sm">
        {result.data.map((item) => (
          <li
            className="relative space-y-1.5 ps-4 pb-4 last:pb-0 before:absolute before:-start-1 before:top-1.5 before:size-2 before:rounded-full before:bg-primary"
            key={item.historyId}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <strong className="text-sm">{item.fieldName}</strong>
              <time
                className="text-xs tabular-nums text-muted-foreground"
                dateTime={item.changedAt}
              >
                {Number.isNaN(Date.parse(item.changedAt))
                  ? item.changedAt
                  : new Intl.DateTimeFormat("en-GB", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Asia/Dubai",
                    }).format(new Date(item.changedAt)) + " GST"}
              </time>
            </div>
            <p>
              <span className="text-muted-foreground">
                <bdi>{item.oldValue || "Not recorded"}</bdi>
              </span>{" "}
              →{" "}
              <bdi className="rounded bg-primary/10 px-1 py-0.5 font-semibold text-secondary dark:text-primary">
                {item.newValue || "Not recorded"}
              </bdi>
            </p>
            <p className="text-xs text-muted-foreground">
              <bdi>{item.changedByName ?? "System"}</bdi>
              {item.reason && <> · {item.reason}</>}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Details({ v }: { v: VendorRecord }) {
  const groups = [
    {
      title: "Trade licence",
      icon: FileCheck2,
      rows: [
        [fields.tradeLicenseNo, v.tradeLicenseNo],
        [
          fields.tradeLicenseExpiry,
          v.tradeLicenseExpiry ? vendorDate(v.tradeLicenseExpiry) : undefined,
        ],
        [
          "Licence source",
          v.licenceSource === "DOCUMENT"
            ? "Document"
            : v.licenceSource === "MANUAL"
              ? "Manual entry"
              : undefined,
        ],
      ],
    },
    {
      title: "Company information",
      icon: Building2,
      rows: [
        [fields.oracleSupplierNumber, v.oracleSupplierNumber],
        ["Tax registration number (TRN)", v.trnNumber],
        [fields.address, v.address],
      ],
    },
    {
      title: "Contacts",
      icon: ContactRound,
      rows: [
        [fields.contactPerson, v.contactPerson],
        [fields.contactEmail, v.contactEmail],
        [fields.contactPhone, v.contactPhone],
        [
          "DIEZ contact",
          v.diezContact?.displayName ||
            (v.coordinatorUserId ? "Assigned" : "Not assigned"),
        ],
      ],
    },
  ] as const;
  return (
    <div className="grid divide-y lg:grid-cols-3 lg:divide-x lg:divide-y-0">
      {groups.map(({ title, icon: Icon, rows }) => (
        <section key={title} className="min-w-0 px-4 py-4 sm:px-6">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Icon
              className="size-6 rounded-md bg-primary/15 p-1 text-secondary dark:text-primary"
              aria-hidden
            />
            {title}
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
            {rows.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 text-sm font-medium">
                  {value?.trim() ? (
                    <bdi dir={label === fields.contactPhone ? "ltr" : "auto"}>
                      {value}
                    </bdi>
                  ) : (
                    <span className="font-normal text-muted-foreground">
                      Not recorded
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

export default function RecordPage() {
  const { vendorId: id } = useParams<{ vendorId: string }>();
  const { can } = usePermission();
  const result = useQuery({
    queryKey: ["vendors", id],
    queryFn: () => record(id),
    retry: false,
  });
  const v = result.data;
  const back = (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className="-ms-3 max-md:min-h-11 text-muted-foreground"
    >
      <Link href="/app/vendors?tab=vendors">
        <ArrowLeft aria-hidden className="rtl:rotate-180" />
        Vendors
      </Link>
    </Button>
  );
  if (!v)
    return (
      <section className="space-y-4 p-4 sm:px-6 lg:px-8">
        {back}
        {result.isError ? (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            Could not load vendor.
            <Button variant="outline" onClick={() => result.refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <div role="status" className="space-y-4">
            <span className="sr-only">Loading vendor…</span>
            <Skeleton className="h-16 w-2/3" />
            <Skeleton className="h-80" />
          </div>
        )}
      </section>
    );
  const manage = v.canManage && can("VENDOR_MANAGE");
  return (
    <section className="space-y-3 bg-card px-3 pb-6 pt-1 text-foreground [overflow-wrap:anywhere] sm:px-6 lg:px-8">
      {back}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-80">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            <bdi>{v.name}</bdi>
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
            <bdi
              dir="ltr"
              className="border-e pe-4 font-mono text-xs text-muted-foreground"
            >
              {v.code}
            </bdi>
            <VendorStatus v={v} />
            <Accreditation v={{ ...v, accreditationReason: null }} />
          </div>
          {v.accreditationReason && (
            <p className="mt-2 text-sm text-muted-foreground">
              Accreditation reason · <bdi>{v.accreditationReason}</bdi>
            </p>
          )}
        </div>
        {manage && (
          <div className="flex gap-2 sm:pt-1">
            <Action vendor={v} />
            <Action vendor={v} stateOnly />
          </div>
        )}
      </header>
      {v.warningText && (
        <Alert variant="warning" role="status">
          <CircleAlert aria-hidden />
          <AlertDescription>{v.warningText}</AlertDescription>
        </Alert>
      )}
      <Compliance id={id} licence={v.tradeLicenseExpiry} />
      <Card
        surface="bordered"
        padding="none"
        className="gap-0 rounded-xl [&_[data-slot=tabs-list]]:max-sm:justify-center [&_[data-slot=tabs-list]]:max-sm:px-2 [&_[data-slot=tabs-trigger]]:max-sm:text-xs border-border/80 [&_[data-slot=tabs-list]]:bg-primary/5 [&_[data-slot=tabs-list]]:rounded-t-xl [&_[data-slot=tabs]]:gap-0 [&_[data-slot=tabs-trigger]]:md:min-h-10 [&_[data-slot=tabs-trigger]]:md:text-xs [&_[data-slot=tabs-list]]:flex-wrap [&_[data-slot=tabs-list]]:gap-x-4 [&_[data-slot=tabs-list]]:gap-y-0 sm:[&_[data-slot=tabs-list]]:gap-x-7"
      >
        <ModuleTabs
          label="Vendor record"
          tabs={[
            {
              id: "details",
              label: "Details",
              content: <Details v={v} />,
            },
            {
              id: "documents",
              label: "Documents",
              content: (
                <Documents
                  id={id}
                  manage={manage && v.isActive}
                  review={can("VENDOR_DOCUMENT_REVIEW")}
                />
              ),
            },
            {
              id: "users",
              label: "Users",
              content: <Accounts id={id} manage={manage} />,
            },
            {
              id: "departments",
              label: "Departments",
              content: (
                <Departments
                  id={id}
                  manage={can("DEPARTMENT_VENDORS_MANAGE")}
                />
              ),
            },
            { id: "history", label: "History", content: <History id={id} /> },
          ]}
        />
      </Card>
    </section>
  );
}
