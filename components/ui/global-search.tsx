"use client";

import { Icon, type IconifyIcon } from "@iconify/react";
import { Command as CommandPrimitive } from "cmdk";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { usePermission } from "@/hooks/usePermission";
import { getFilteredNavGroups, isPureSystemAdmin } from "@/lib/navigation/internal-nav";
import { cn } from "@/lib/utils";
import { Command, CommandGroup, CommandItem, CommandList } from "./command";
import { commandCenterIcons as icons } from "./command-center-icons";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./dialog";
import { internalSidebarIcons } from "./layouts/internal-sidebar-icons";
import { useCommandRecords } from "./use-command-records";

const scopes = [
  { name: "All", icon: 'solar:magnifier-bold-duotone', color: 'blue' },
  { name: "Actions", icon: 'solar:add-square-bold-duotone', color: 'emerald' },
  { name: "Pages", icon: 'solar:bookmark-square-minimalistic-bold-duotone', color: 'orange' },
  { name: "Records", icon: 'solar:mouse-bold-duotone', color: 'pink' },
] as const;

type Scope = (typeof scopes)[number]["name"];
type Entry = {
  title: string;
  href: string;
  detail?: string;
  icon: string | IconifyIcon;
  keywords?: string;
};

const shortcuts = [
  { title: "Create requisition", detail: "Start a new request", href: "/app/requests/new", icon: icons.action, permissions: ["REQUISITION_CREATE", "REQUISITION.CREATE"] },
  { title: "Review approvals", detail: "Open your approval inbox", href: "/app/approvals", icon: internalSidebarIcons["nav-approvals"], navId: "nav-approvals" },
  { title: "Add employee", detail: "Create a workforce record", href: "/app/employees/new", icon: internalSidebarIcons["nav-employees"], permissions: ["EMPLOYEE_CREATE"] },
  { title: "My requests", detail: "Track your requisitions", href: "/app/requests?scope=mine", icon: internalSidebarIcons["nav-requisitions"], navId: "sub-my-requests" },
  { title: "Open schedule", detail: "View your work calendar", href: "/app/schedule", icon: internalSidebarIcons["nav-schedule"], navId: "nav-schedule" },
  { title: "Open budget control", detail: "Review allocations and spending", href: "/app/budget", icon: internalSidebarIcons["nav-budget"], navId: "nav-budget" },
  { title: "Open vendor directory", detail: "Find outsourcing partners", href: "/app/vendors", icon: internalSidebarIcons["nav-vendors"], navId: "nav-vendors" },
  { title: "Open my documents", detail: "View your employee documents", href: "/app/my-docs", icon: internalSidebarIcons["nav-my-docs"], navId: "nav-my-docs" },
];

const additionalPages = [
  { title: "My Profile", href: "/app/profile", icon: internalSidebarIcons["nav-user-dashboard"] },
  { title: "Business Units", href: "/app/administration/master-data/organization?view=grouped&type=2", navId: "sub-org", icon: internalSidebarIcons["nav-admin-group"] },
  { title: "Departments", href: "/app/administration/master-data/organization?view=grouped&type=3", navId: "sub-org", icon: internalSidebarIcons["nav-admin-group"] },
  { title: "Sections", href: "/app/administration/master-data/organization?view=grouped&type=4", navId: "sub-org", icon: internalSidebarIcons["nav-admin-group"] },
  { title: "HR Review", href: "/app/approvals?tab=mine", navId: "nav-approvals", icon: internalSidebarIcons["nav-approvals"] },
  { title: "Workforce Management", href: "/app/workforce", navId: "nav-employees", icon: internalSidebarIcons["nav-employees"] },
];

const recordIcons: Record<string, string | IconifyIcon> = {
  People: internalSidebarIcons["nav-employees"],
  Requests: internalSidebarIcons["nav-requisitions"],
  Candidates: internalSidebarIcons["nav-candidates"],
  Vendors: internalSidebarIcons["nav-vendors"],
  Organization: internalSidebarIcons["nav-admin-group"],
};

const keyClass = "rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[11px] leading-none text-muted-foreground";

export function GlobalSearch({ className }: { className?: string } = {}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("All");
  const { can, user, permissions, isSuperAdmin } = usePermission();
  const router = useRouter();

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) {
      setQuery("");
      setScope("All");
    }
  }

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.repeat) return;
      event.preventDefault();
      changeOpen(!open);
    }

    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, [open]);

  const roles = user?.roles ?? [];
  const navContext = {
    userId: user?.userId,
    username: user?.username,
    roles,
    permissions,
    scopes: user?.scopes,
    isSuperAdmin,
    isSystemAdmin: !isSuperAdmin && (roles.includes("SYSTEM_ADMIN") || roles.includes("ADMIN")),
  };
  const groups = getFilteredNavGroups(navContext);
  const navIds = new Set(groups.flatMap(group => group.items.flatMap(item => [item.id, ...(item.items ?? []).map(sub => sub.id)])));
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const searching = terms.length > 0;
  const showsActions = scope === "All" || scope === "Actions";
  const showsPages = scope === "Pages" || (scope === "All" && searching);
  const showsRecords = scope === "All" || scope === "Records";
  const { records, pending, partialFailure } = useCommandRecords(query, open && showsRecords);
  const matches = (entry: Entry) => {
    const value = `${entry.title} ${entry.detail ?? ""} ${entry.keywords ?? ""} ${entry.href.replace(/[-/?=&]/g, " ")}`.toLowerCase();
    return terms.every(term => value.includes(term));
  };
  const actions = showsActions ? shortcuts.filter(action =>
    (action.permissions ? action.permissions.some(can) && !isPureSystemAdmin(navContext) : !action.navId || navIds.has(action.navId)) &&
    matches(action)
  ) : [];
  const seen = new Set<string>();
  const pages = showsPages ? [...groups.flatMap(group => group.items.flatMap(item => {
    const icon = internalSidebarIcons[item.id] ?? icons.records;
    const entries = (item.items?.length ? item.items : item.url ? [{ title: item.title, url: item.url }] : [])
      .map(sub => ({ title: sub.title, href: sub.url, detail: group.groupLabel, keywords: item.title, icon }));
    return entries.filter(entry => {
      if (seen.has(entry.href) || !matches(entry)) return false;
      seen.add(entry.href);
      return true;
    });
  })), ...additionalPages.filter(entry => (!entry.navId || navIds.has(entry.navId)) && matches(entry))] : [];

  function renderEntry(entry: Entry, value: string, tile = false) {
    return (
      <CommandItem
        key={value}
        value={value}
        onSelect={() => {
          changeOpen(false);
          router.push(entry.href);
        }}
        className={cn(
          "min-h-12 min-w-0 rounded-lg transition-colors data-[selected=true]:bg-primary/12 data-[selected=true]:text-card-foreground motion-reduce:transition-none",
          tile && "border border-border/80 bg-card px-3 py-2.5 data-[selected=true]:border-primary/50",
        )}
      >
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-md bg-muted text-foreground", tile && "size-9 bg-primary/10 text-primary")}>
          <Icon icon={entry.icon} className="size-[18px] text-current" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block break-words font-medium leading-tight">{entry.title}</span>
          {entry.detail && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{entry.detail}</span>}
        </span>
        {tile && <Icon icon={icons.arrow} className="hidden size-3.5 text-muted-foreground sm:block" aria-hidden="true" />}
      </CommandItem>
    );
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="Search workspace"
          aria-keyshortcuts="Control+K Meta+K"
          className={cn("flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-primary md:h-10 md:w-44 md:justify-start md:border md:border-border md:bg-muted/35 md:px-3 lg:w-64", className)}
        >
          <Icon icon={icons.search} className="size-[18px] shrink-0" aria-hidden="true" />
          <span className="text-sm md:hidden">Search</span>
          <span className="hidden flex-1 truncate text-left text-sm md:block">Search workspace</span>
          <kbd className={cn(keyClass, "hidden shrink-0 lg:inline")} aria-hidden="true">Ctrl / ⌘ K</kbd>
        </button>
      </DialogTrigger>

      <DialogContent className="flex max-h-[calc(100dvh-1rem)] overflow-hidden rounded-2xl p-0 sm:max-w-[42rem] sm:p-0">
        <DialogTitle className="sr-only">Command center</DialogTitle>
        <DialogDescription className="sr-only">Find pages, actions and workspace records.</DialogDescription>
        <Command label="Search workspace" shouldFilter={false} loop className="h-auto min-h-0 rounded-none bg-card text-card-foreground">
          <div className="flex h-16 shrink-0 items-center gap-3 px-4 pr-14 sm:px-5 sm:pr-14">
            <Icon icon={icons.search} className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <CommandPrimitive.Input
              ref={inputRef}
              value={query}
              onValueChange={setQuery}
              placeholder="Search pages, actions, and records…"
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div aria-label="Search filters" className="flex shrink-0 flex-wrap gap-1.5 border-y border-border/75 bg-muted/20 px-3 py-2 sm:px-5" onKeyDown={event => {
            if (event.key === "Enter") event.stopPropagation();
          }}>
            {scopes.map(filter => (
              <button
                key={filter.name}
                type="button"
                aria-pressed={scope === filter.name}
                onClick={() => {
                  setScope(filter.name);
                  inputRef.current?.focus();
                }}
                className="flex min-h-11 cursor-pointer items-center gap-1 rounded-lg border border-transparent px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary aria-pressed:border-border aria-pressed:bg-card aria-pressed:text-foreground sm:min-h-8 sm:gap-1.5 sm:px-3"
              >
                <Icon icon={filter.icon} className={cn("size-4", `text-${filter.color}-600`)} aria-hidden="true" />
                {filter.name}
              </button>
            ))}
          </div>
          <CommandList className="min-h-0 max-h-[min(50dvh,28rem)] scroll-py-3 overscroll-contain px-3 py-3 sm:px-5">
            {actions.length > 0 && (
              <CommandGroup heading={searching ? "Actions" : "Quick actions"} className={cn("p-0 [&_[cmdk-group-heading]]:mb-2 [&_[cmdk-group-heading]]:px-0", !searching && "[&_[cmdk-group-items]]:grid [&_[cmdk-group-items]]:gap-2 sm:[&_[cmdk-group-items]]:grid-cols-2")}>
                {actions.map(entry => renderEntry(entry, `action:${entry.href}`, !searching))}
              </CommandGroup>
            )}
            {pages.length > 0 && (
              <CommandGroup heading="Pages">
                {pages.map(entry => renderEntry(entry, `page:${entry.href}`))}
              </CommandGroup>
            )}
            {showsRecords && Array.from(new Set(records.map(record => record.category))).map(category => {
              const group = records.filter(record => record.category === category);
              if (!group.length) return null;
              return (
                <CommandGroup key={category} heading={category}>
                  {group.map(record => renderEntry({
                    ...record,
                    icon: recordIcons[category] ?? icons.records,
                  }, `record:${category}:${record.id}`))}
                </CommandGroup>
              );
            })}
            {!actions.length && !pages.length && !records.length && !pending && (
              <div className="grid min-h-40 place-content-center gap-1 px-4 text-center" role="status">
                <Icon icon={icons.search} className="mx-auto mb-2 size-6 text-muted-foreground" aria-hidden="true" />
                <p className="text-sm font-semibold">{searching ? "No matches found" : "Search workspace records"}</p>
                <p className="text-xs text-muted-foreground">{searching ? "Try another term or search across all categories." : "Enter a name, title, or record number."}</p>
              </div>
            )}
            {pending && <p role="status" className="px-2 py-3 text-sm text-muted-foreground">Searching records…</p>}
            {partialFailure && <p role="status" className="px-2 py-3 text-sm text-muted-foreground">Some record sources are unavailable.</p>}
          </CommandList>
          <div className="flex min-h-11 shrink-0 items-center gap-4 border-t border-border/75 bg-muted/30 px-4 text-xs text-muted-foreground sm:px-5">
            <span className="flex items-center gap-1.5"><kbd className={keyClass}>↑ ↓</kbd> Select</span>
            <span className="flex items-center gap-1.5"><kbd className={keyClass}>↵</kbd> Open</span>
            <span className="ml-auto flex items-center gap-1.5"><kbd className={keyClass}>Esc</kbd> Close</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
