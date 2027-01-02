"use client";
import { vendorDate } from "../vendorDates";
import Link from "next/link";
import {
  ArrowLeft,
  Ban,
  Building2,
  Check,
  CircleAlert,
  Clock3,
  ContactRound,
  Copy,
  FileCheck2,
  FileText,
  History as HistoryIcon,
  Info,
  Pencil,
  Users,
} from "lucide-react";
import { Accreditation } from "../VendorStatus";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useParams, useSearchParams } from "next/navigation";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Compliance, useVendorDocuments } from "../Compliance";
import { usePermission } from "@/hooks/usePermission";
import { VendorForm, fields } from "../VendorForm";
import type { VendorRecord } from "@/lib/vendor-portal/types";

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "VN";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      onClick={() => {
        void navigator.clipboard?.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {copied ? (
        <Check className="size-3.5 text-emerald-600" aria-hidden />
      ) : (
        <Copy className="size-3.5" aria-hidden />
      )}
    </button>
  );
}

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
          className={
            stateOnly
              ? "h-9 gap-1.5 rounded-xl border-border bg-card px-3.5 text-xs font-semibold"
              : "h-9 gap-1.5 rounded-xl px-4 text-xs font-semibold"
          }
        >
          {stateOnly ? (
            <Ban className="size-3.5" aria-hidden />
          ) : (
            <Pencil className="size-3.5" aria-hidden />
          )}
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
  const licenceSource =
    v.licenceSource === "DOCUMENT"
      ? "Document"
      : v.licenceSource === "MANUAL"
        ? "Manual entry"
        : undefined;
  const diezContact =
    v.diezContact?.displayName ||
    (v.coordinatorUserId ? "Assigned" : undefined);

  return (
    <div className="divide-y divide-border">
      {/* Trade licence */}
      <section className="px-5 py-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <FileCheck2
              className="size-4 text-muted-foreground"
              aria-hidden
            />
            Trade licence
          </h2>
          <span className="text-xs text-muted-foreground">Registry details</span>
        </div>

        <dl className="grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted-foreground">
              {fields.tradeLicenseNo}
            </dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-foreground">
              {v.tradeLicenseNo?.trim() ? (
                <>
                  <bdi dir="ltr">{v.tradeLicenseNo}</bdi>
                  <CopyButton
                    value={v.tradeLicenseNo}
                    label={fields.tradeLicenseNo}
                  />
                </>
              ) : (
                <span className="font-normal italic text-muted-foreground">
                  Not recorded
                </span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">
              {fields.tradeLicenseExpiry}
            </dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {v.tradeLicenseExpiry ? (
                vendorDate(v.tradeLicenseExpiry)
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
                  <Clock3 className="size-3" aria-hidden />
                  Not recorded
                </span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">Licence source</dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {licenceSource || (
                <span className="font-normal italic text-muted-foreground">
                  Not recorded
                </span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {/* Company information */}
      <section className="px-5 py-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Building2 className="size-4 text-muted-foreground" aria-hidden />
            Company information
          </h2>
          <span className="text-xs text-muted-foreground">Legal &amp; Tax</span>
        </div>

        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">
              {fields.oracleSupplierNumber}
            </dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {v.oracleSupplierNumber?.trim() ? (
                <bdi dir="ltr">{v.oracleSupplierNumber}</bdi>
              ) : (
                <span className="font-normal italic text-muted-foreground">
                  Not recorded
                </span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">
              Tax registration number (TRN)
            </dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-foreground">
              {v.trnNumber?.trim() ? (
                <>
                  <bdi dir="ltr">{v.trnNumber}</bdi>
                  <CopyButton
                    value={v.trnNumber}
                    label="Tax registration number"
                  />
                </>
              ) : (
                <span className="font-normal italic text-muted-foreground">
                  Not recorded
                </span>
              )}
            </dd>
          </div>

          <div className="sm:col-span-2">
            <dt className="text-xs text-muted-foreground">{fields.address}</dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {v.address?.trim() ? (
                <bdi>{v.address}</bdi>
              ) : (
                <span className="font-normal italic text-muted-foreground">
                  Not recorded
                </span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {/* Contacts */}
      <section className="px-5 py-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <ContactRound
              className="size-4 text-muted-foreground"
              aria-hidden
            />
            Contacts
          </h2>
          <span className="text-xs text-muted-foreground">
            Account ownership
          </span>
        </div>

        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">
              {fields.contactPerson}
            </dt>
            <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-foreground">
              {v.contactPerson?.trim() ? (
                <>
                  <span
                    aria-hidden
                    className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground"
                  >
                    {getInitials(v.contactPerson)}
                  </span>
                  <bdi>{v.contactPerson}</bdi>
                </>
              ) : (
                <span className="font-normal italic text-muted-foreground">
                  Not recorded
                </span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">
              {fields.contactEmail}
            </dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {v.contactEmail?.trim() ? (
                <a
                  href={`mailto:${v.contactEmail}`}
                  className="underline decoration-border underline-offset-4 hover:text-primary"
                >
                  {v.contactEmail}
                </a>
              ) : (
                <span className="font-normal italic text-muted-foreground">
                  Not recorded
                </span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">
              {fields.contactPhone}
            </dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {v.contactPhone?.trim() ? (
                <bdi dir="ltr">{v.contactPhone}</bdi>
              ) : (
                <span className="font-normal italic text-muted-foreground">
                  Not recorded
                </span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted-foreground">DIEZ contact</dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {diezContact ? (
                <bdi>{diezContact}</bdi>
              ) : (
                <span className="font-normal italic text-muted-foreground">
                  Not assigned
                </span>
              )}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

export default function RecordPage() {
  const { vendorId: id } = useParams<{ vendorId: string }>();
  const searchParams = useSearchParams();
  const { can } = usePermission();
  const result = useQuery({
    queryKey: ["vendors", id],
    queryFn: () => record(id),
    retry: false,
  });
  const docsResult = useVendorDocuments(id);
  const [localTab, setLocalTab] = useState<string | null>(null);

  const v = result.data;
  const back = (
    <Button
      asChild
      variant="outline"
      size="sm"
      className="h-8 gap-1.5 rounded-full border-border bg-card px-3 text-xs font-medium text-muted-foreground hover:text-foreground"
    >
      <Link href="/app/vendors?tab=vendors">
        <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden />
        Back to Vendors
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
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-96 rounded-2xl" />
          </div>
        )}
      </section>
    );

  const manage = v.canManage && can("VENDOR_MANAGE");
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Dubai",
  }).format(new Date());
  const activeDocs = (docsResult.data ?? []).filter((d) => !d.noLongerRequired);
  const mandatoryDocs = activeDocs.filter((d) => d.mandatory);
  const acceptedDocs = mandatoryDocs.filter(
    (d) =>
      d.latest?.reviewState === "ACCEPTED" &&
      (!d.expiryDate || d.expiryDate >= today),
  ).length;

  const activeTab = localTab ?? searchParams.get("tab") ?? "details";
  function selectTab(nextTab: string) {
    setLocalTab(nextTab);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", nextTab);
    url.hash = "";
    window.history.pushState(null, "", url);
  }

  const tabs = [
    { id: "details", label: "Details", icon: Info },
    {
      id: "documents",
      label: "Documents",
      icon: FileText,
      count:
        mandatoryDocs.length > 0
          ? `${acceptedDocs}/${mandatoryDocs.length}`
          : undefined,
    },
    { id: "users", label: "Users", icon: Users },
    { id: "departments", label: "Departments", icon: Building2 },
    { id: "history", label: "History", icon: HistoryIcon },
  ];

  return (
    <section className="w-full min-h-full bg-background px-4 py-5 text-foreground [overflow-wrap:anywhere] sm:px-6 lg:px-8">
      <div className="relative w-full mx-auto grid items-start gap-4 lg:flex lg:gap-5">
        {/* Left Main Column */}
        <div className="min-w-0 w-full flex flex-col gap-4 lg:w-[calc(100%-300px)]">
          {/* Top Vendor Identity Card */}
          <header className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {back}
              {manage && (
                <div className="flex items-center gap-2">
                  <Action vendor={v} />
                  <Action vendor={v} stateOnly />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div
                aria-hidden
                className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-base font-bold text-white"
              >
                {getInitials(v.name)}
              </div>

              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  <bdi>{v.name}</bdi>
                </h1>

                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <bdi
                    dir="ltr"
                    className="rounded-md border border-border bg-muted/40 px-2 py-0.5 font-mono text-xs text-muted-foreground"
                  >
                    {v.code}
                  </bdi>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-foreground">
                    <span
                      aria-hidden
                      className={
                        v.isActive
                          ? "size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
                          : "size-1.5 rounded-full bg-muted-foreground"
                      }
                    />
                    {v.isActive ? "Active" : "Inactive"}
                  </span>

                  <Accreditation v={{ ...v, accreditationReason: null }} />
                </div>
              </div>
            </div>
          </header>

          {v.warningText && (
            <Alert variant="warning" role="status">
              <CircleAlert aria-hidden />
              <AlertDescription>{v.warningText}</AlertDescription>
            </Alert>
          )}

          {/* Main Tabbed Card */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <Tabs
              value={activeTab}
              onValueChange={selectTab}
              activationMode="manual"
              className="w-full min-w-0 gap-0"
            >
              <TabsList
                aria-label="Vendor record"
                className="px-5"
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <TabsTrigger
                      key={tab.id}
                      value={tab.id}
                      className="gap-1.5 text-xs pt-3 pb-2 px-1"
                    >
                      <Icon className="size-3.5" aria-hidden />
                      <span>{tab.label}</span>
                      {tab.count && (
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
                          {tab.count}
                        </span>
                      )}
                    </TabsTrigger>
                  );
                })}
              </TabsList>

              <TabsContent value="details" className="mt-0 min-w-0">
                <Details v={v} />
              </TabsContent>
              <TabsContent value="documents" className="mt-0 min-w-0">
                <Documents
                  id={id}
                  manage={manage && v.isActive}
                  review={can("VENDOR_DOCUMENT_REVIEW")}
                />
              </TabsContent>
              <TabsContent value="users" className="mt-0 min-w-0">
                <Accounts id={id} manage={manage} />
              </TabsContent>
              <TabsContent value="departments" className="mt-0 min-w-0">
                <Departments
                  id={id}
                  manage={can("DEPARTMENT_VENDORS_MANAGE")}
                />
              </TabsContent>
              <TabsContent value="history" className="mt-0 min-w-0">
                <History id={id} />
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Right Compliance Sidebar */}
        <Compliance
          id={id}
          licence={v.tradeLicenseExpiry}
          onOpenDocuments={() => selectTab("documents")}
        />
      </div>
    </section>
  );
}
