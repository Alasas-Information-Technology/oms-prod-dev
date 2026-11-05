"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { CalendarRange, CalendarClock, Tags, ShieldAlert, Inbox, Search, Plus } from "lucide-react";
import { usePageBar } from "@/components/ui/layouts/page-bar-context";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { getActivePersonaId, PERSONA_AUTH_MAP } from "@/src/lib/demo-data/persona-auth";
import { FiscalYearTab, BudgetPeriodTab, BudgetCategoriesTab } from "@/components/budget/master";

/**
 * Budget Master Data
 *
 * Tabbed configuration page for budget reference data.
 * Access: SUPER_ADMIN only (nav item is hidden for everyone else, and the page guards itself).
 *
 * To add a new tab, append an entry to MASTER_TABS and render its content
 * in the matching TabsContent (see renderTabContent).
 */

type MasterTabId = "fiscal-year" | "budget-period" | "budget-categories";

interface MasterTab {
  id: MasterTabId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MASTER_TABS: MasterTab[] = [
  {
    id: "fiscal-year",
    label: "Fiscal Year",
    description: "Define fiscal years and their start / end dates.",
    icon: CalendarRange,
  },
  {
    id: "budget-period",
    label: "Budget Period",
    description: "Manage budget periods within each fiscal year.",
    icon: CalendarClock,
  },
  {
    id: "budget-categories",
    label: "Budget Categories",
    description: "Maintain the categories used to classify budget lines.",
    icon: Tags,
  },
];

const DEFAULT_TAB: MasterTabId = MASTER_TABS[0].id;

function getSearchPlaceholder(tabId: MasterTabId): string {
  switch (tabId) {
    case "fiscal-year":
      return "Search fiscal years, code, Oracle name...";
    case "budget-period":
      return "Search periods, code, fiscal year, Oracle name...";
    case "budget-categories":
      return "Search categories, code, name, Oracle account...";
    default:
      return "Search...";
  }
}

function getAddButtonLabel(tabId: MasterTabId): string {
  switch (tabId) {
    case "fiscal-year":
      return "Add Fiscal Year";
    case "budget-period":
      return "Add Budget Period";
    case "budget-categories":
      return "Add Category";
    default:
      return "Add Item";
  }
}

/** Resolves whether the current user is a Super Admin (mirrors InternalSidebar logic). */
function useIsSuperAdmin(): boolean | null {
  const { user } = useAuth();
  const [isSuper, setIsSuper] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    if (user && user.roles && user.roles.length > 0) {
      setIsSuper(
        user.username?.toLowerCase() === "admin" ||
        user.roles.includes("SUPER_ADMIN") ||
        user.roles.includes("SUPERADMIN") ||
        Boolean((user as any).isSuperAdmin)
      );
      return;
    }
    const personaId = getActivePersonaId();
    const config = PERSONA_AUTH_MAP[personaId];
    setIsSuper(
      personaId === "usr-superadmin" ||
      Boolean(config?.roles.includes("SUPER_ADMIN") || config?.roles.includes("SUPERADMIN"))
    );
  }, [user]);

  return isSuper;
}

function EmptyTabPlaceholder({ tab }: { tab: MasterTab }) {
  const Icon = tab.icon;
  return (
    <div className="rounded-lg border border-dashed border-border/70 bg-card/60 backdrop-blur-sm p-10 flex flex-col items-center justify-center text-center min-h-[320px] animate-in fade-in-50 duration-200">
      <div className="h-12 w-12 rounded-md bg-primary/10 text-primary flex items-center justify-center mb-4">
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="text-base font-semibold text-foreground">{tab.label}</h2>
      <p className="text-sm text-muted-foreground mt-1 max-w-md">{tab.description}</p>
      <div className="mt-5 inline-flex items-center gap-2 text-xs text-muted-foreground">
        <Inbox className="h-3.5 w-3.5" />
        <span>No content configured yet.</span>
      </div>
    </div>
  );
}

function renderTabContent(
  tab: MasterTab,
  search: string,
  isAddOpen: boolean,
  onAddOpenChange: (open: boolean) => void
) {
  switch (tab.id) {
    case "fiscal-year":
      return (
        <FiscalYearTab
          search={search}
          isAddOpen={isAddOpen}
          onAddOpenChange={onAddOpenChange}
        />
      );
    case "budget-period":
      return (
        <BudgetPeriodTab
          search={search}
          isAddOpen={isAddOpen}
          onAddOpenChange={onAddOpenChange}
        />
      );
    case "budget-categories":
      return (
        <BudgetCategoriesTab
          search={search}
          isAddOpen={isAddOpen}
          onAddOpenChange={onAddOpenChange}
        />
      );
    default:
      return <EmptyTabPlaceholder tab={tab} />;
  }
}

function BudgetMasterContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { setCustomCrumbs } = usePageBar();
  const isSuper = useIsSuperAdmin();

  const [searchQuery, setSearchQuery] = React.useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false);

  // Active tab persisted in ?tab= (shareable + back-button safe)
  const tabFromUrl = searchParams.get("tab") as MasterTabId | null;
  const activeTab: MasterTabId = MASTER_TABS.some((t) => t.id === tabFromUrl)
    ? (tabFromUrl as MasterTabId)
    : DEFAULT_TAB;

  const handleTabChange = React.useCallback(
    (value: string) => {
      setSearchQuery("");
      setIsAddDialogOpen(false);
      const params = new URLSearchParams(searchParams.toString());
      if (value === DEFAULT_TAB) params.delete("tab");
      else params.set("tab", value);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Breadcrumb reflects the active tab: Administration / Budget / Master / <Tab>
  const activeTabLabel = MASTER_TABS.find((t) => t.id === activeTab)?.label ?? "";

  React.useEffect(() => {
    setCustomCrumbs([
      { label: "Administration", href: "/app/administration" },
      { label: "Budget", href: "/app/budget" },
      { label: "Master", href: "/app/budget/master" },
      { label: activeTabLabel, isCurrent: true },
    ]);
  }, [setCustomCrumbs, activeTabLabel]);

  // Clear custom crumbs only when leaving the page
  React.useEffect(() => () => setCustomCrumbs(null), [setCustomCrumbs]);

  if (isSuper === null) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-96 rounded-md" />
        <Skeleton className="h-80 rounded-md" />
      </div>
    );
  }

  if (!isSuper) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="rounded-lg border border-border/60 bg-card p-8 text-center max-w-md">
          <ShieldAlert className="h-8 w-8 text-destructive mx-auto mb-3" />
          <h1 className="text-base font-semibold">Access restricted</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Budget Master is available to Super Administrators only.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-[calc(100vh-4rem)] h-full w-full p-5 sm:p-6 animate-in fade-in-50 duration-200">
      <Tabs value={activeTab} onValueChange={handleTabChange} className="flex flex-col flex-1 h-full gap-4">
        {/* Header row: Tabs on the left, Search bar + Add button on the right */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/80 pb-2.5 shrink-0">
          {/* Left: Underline Tabs */}
          <TabsList className="h-auto flex items-center justify-start gap-6 sm:gap-7 rounded-none border-0 bg-transparent p-0 shadow-none overflow-x-auto scrollbar-none">
            {MASTER_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  id={`budget-master-tab-${tab.id}`}
                  className="relative flex items-center gap-2 rounded-none border-0 bg-transparent px-1 pb-2.5 pt-1 text-xs sm:text-sm font-medium text-muted-foreground shadow-none hover:bg-transparent hover:text-foreground data-[state=active]:border-0 data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-sm after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100 cursor-pointer"
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {/* Right: Search Input + Add Button */}
          <div className="flex items-center gap-2.5 sm:ml-auto">
            <div className="relative w-full sm:w-72">
              <Input
                placeholder={getSearchPlaceholder(activeTab)}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                startIcon={<Search className="h-3.5 w-3.5 text-muted-foreground" />}
                className="h-9 text-xs bg-card dark:bg-background border-border/70 shadow-2xs"
              />
            </div>

            <Button
              onClick={() => setIsAddDialogOpen(true)}
              variant="primary"
              className="h-9 px-3.5 gap-1.5 cursor-pointer rounded-md font-medium text-xs shadow-2xs shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{getAddButtonLabel(activeTab)}</span>
            </Button>
          </div>
        </div>

        {MASTER_TABS.map((tab) => (
          <TabsContent key={tab.id} value={tab.id} className="flex flex-col flex-1 h-full mt-0">
            {renderTabContent(tab, searchQuery, isAddDialogOpen, setIsAddDialogOpen)}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

export default function BudgetMasterPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-6 space-y-4">
          <Skeleton className="h-10 w-96 rounded-md" />
          <Skeleton className="h-80 rounded-md" />
        </div>
      }
    >
      <BudgetMasterContent />
    </React.Suspense>
  );
}
