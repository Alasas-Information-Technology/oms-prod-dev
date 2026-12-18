"use client";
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
    ? vendor.active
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
        <Button variant="outline" className="min-h-11">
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
  return (
    <ol className="divide-y p-4">
      {result.isError ? (
        <li role="alert">Could not load history.</li>
      ) : (
        result.data?.map((item, i) => (
          <li className="py-3" key={i}>
            <bdi>{item.displayName ?? "System"}</bdi> · {item.atText}
            <p>
              {item.fieldText} <bdi>{item.oldValue}</bdi> →{" "}
              <bdi>{item.newValue}</bdi>
            </p>
            <p>{item.reason}</p>
          </li>
        ))
      )}
    </ol>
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
  if (!v)
    return (
      <p role="status">
        {result.isError ? "Could not load vendor." : "Loading vendor…"}
      </p>
    );
  const manage = v.canManage && can("VENDOR_MANAGE");
  return (
    <section className="space-y-4 p-4 [overflow-wrap:anywhere]">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">
          <bdi>{v.name}</bdi>
        </h1>
        <p>
          <bdi dir="ltr">{v.code}</bdi> · {v.active ? "Active" : "Inactive"}
        </p>
        <p>
          {v.accreditationText} {v.accreditationReason}
        </p>
        {v.warningText && <p role="status">{v.warningText}</p>}
        {manage && (
          <div className="flex gap-2">
            <Action vendor={v} />
            <Action vendor={v} stateOnly />
          </div>
        )}
      </header>
      <ModuleTabs
        label="Vendor record"
        tabs={[
          {
            id: "details",
            label: "Details",
            content: (
              <dl className="grid gap-4 p-4 sm:grid-cols-2">
                {(Object.keys(fields) as (keyof typeof fields)[]).map((key) => (
                  <div key={key}>
                    <dt>{fields[key]}</dt>
                    <dd>
                      <bdi
                        dir={key === "phone" || key === "code" ? "ltr" : "auto"}
                      >
                        {key === "tradeLicenseExpiry"
                          ? v.licenceExpiryText
                          : v[key]}
                      </bdi>
                    </dd>
                  </div>
                ))}
                <div>
                  <dt>DIEZ contact</dt>
                  <dd>
                    <bdi>{v.diezContact?.displayName}</bdi>
                  </dd>
                </div>
              </dl>
            ),
          },
          {
            id: "documents",
            label: "Documents",
            content: (
              <Documents
                id={id}
                manage={manage}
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
              <Departments id={id} manage={can("DEPARTMENT_VENDORS_MANAGE")} />
            ),
          },
          { id: "history", label: "History", content: <History id={id} /> },
        ]}
      />
    </section>
  );
}
