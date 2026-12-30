"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { FileCheck2, Plus, Store, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getReviewList } from "@/lib/vendor-compliance/api";
import {
  departmentGroupsKey,
  listDepartmentGroups,
} from "@/lib/api/vendor-groups";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import Directory from "./Directory";
import ReviewList from "./ReviewList";
import DepartmentGroups from "./DepartmentGroups";

export default function VendorsPage() {
  const { user, isLoading } = useAuth();
  const params = useSearchParams();
  const requested = params.get("tab");
  const [vendorTotal, setVendorTotal] = useState<number | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string | undefined>(
    () => params.get("group") || undefined,
  );
  const can = (permission: string) =>
    userHasPermission(user?.permissions ?? [], permission);
  const view = can("VENDOR_VIEW");
  const review = can("VENDOR_DOCUMENT_REVIEW");
  const manage = can("VENDOR_MANAGE");
  const groups = useQuery({
    queryKey: [...departmentGroupsKey, user?.userId],
    queryFn: listDepartmentGroups,
    enabled: Boolean(user),
    retry: false,
    staleTime: 30000,
  });
  const reviewSummary = useQuery({
    queryKey: ["vendor-documents-review-count", user?.userId],
    queryFn: () => getReviewList("WAITING", 1),
    enabled: Boolean(user && review),
    retry: false,
    staleTime: 30000,
  });
  if (
    isLoading ||
    (user && groups.isPending && (requested === "groups" || (!view && !review)))
  )
    return (
      <p role="status" className="p-4">
        Checking access…
      </p>
    );

  const tabs = [
    {
      id: "vendors",
      label: "Vendors",
      icon: Store,
      count: vendorTotal,
      allowed: view,
    },
    {
      id: "documents",
      label: "Documents to review",
      icon: FileCheck2,
      count: reviewSummary.data?.counts?.WAITING ?? reviewSummary.data?.total ?? null,
      allowed: review,
    },
    {
      id: "groups",
      label: "Department groups",
      icon: Users,
      count: groups.data?.length ?? null,
      allowed: groups.isSuccess,
    },
  ].filter((t) => t.allowed);

  const active = tabs.find((t) => t.id === requested) ?? tabs[0];
  if (!active) {
    return (
      <p className="p-4" role="alert">
        You don’t have access to this page.
      </p>
    );
  }

  function selectTab(id: string, groupId?: string) {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", id);
    if (groupId) {
      url.searchParams.set("group", groupId);
      setSelectedGroupId(groupId);
    } else if (id !== "groups") {
      url.searchParams.delete("group");
    }
    url.hash = "";
    window.history.pushState(null, "", url);
  }

  return (
    <div className="min-w-0 text-foreground bg-surface flex flex-col gap-5">
      <header className="bg-surface flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Vendors
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <p className="hidden text-xs text-muted-foreground md:block">
            Check accreditation, track licence expiries and compare vendors
          </p>
          {manage && (
            <Button
              asChild
              size="sm"
              className="h-9 shrink-0 gap-1.5 rounded-xl px-4 text-xs font-semibold"
            >
              <Link href="/app/vendors/new">
                <Plus className="size-3.5" aria-hidden />
                New vendor
              </Link>
            </Button>
          )}
        </div>
      </header>

      <div className="flex flex-col bg-background">
        <Tabs
        value={active.id}
        onValueChange={selectTab}
        activationMode="manual"
        className="w-full min-w-0"
      >
        <TabsList
          aria-label="Vendors"
          className="px-5 bg-surface"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="gap-2 pb-3"
              >
                <Icon className="size-3.5" aria-hidden />
                <span>{tab.label}</span>
                {tab.count !== null && tab.count !== undefined && (
                  <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                    {tab.count}
                  </span>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {view && (
          <TabsContent value="vendors" className="mt-0 min-w-0 px-5">
            <Directory
              manage={manage}
              collections={groups.data ?? []}
              onOpenCollections={(groupId) => selectTab("groups", groupId)}
              onTotalChange={setVendorTotal}
            />
          </TabsContent>
        )}
        {review && (
          <TabsContent value="documents" className="mt-0 min-w-0 px-5">
            <ReviewList />
          </TabsContent>
        )}
        {groups.isSuccess && (
          <TabsContent value="groups" className="mt-0 min-w-0 px-5">
            <DepartmentGroups
              selectedGroupId={selectedGroupId}
              onSelectGroup={setSelectedGroupId}
            />
          </TabsContent>
        )}
      </Tabs>
      </div>
    </div>
  );
}
