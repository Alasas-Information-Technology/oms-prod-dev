"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  Search,
  Building2,
  Network,
  ShieldCheck,
  Wallet,
  FileText,
  Settings,
  LayoutDashboard,
  Users,
  UserPlus,
  Store,
  BarChart3,
  Receipt,
  UserCheck,
  SlidersHorizontal,
  Layers,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"

export function GlobalSearch({ className }: { className?: string } = {}) {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()

  const navigateTo = (url: string) => {
    setOpen(false)
    router.push(url)
  }

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  return (
    <>
      {/* Desktop/Tablet Compact Search Bar (>= md) */}
      <Button
        type="button"
        onClick={() => setOpen(true)}
        variant="outline"
        className={cn(
          "group hidden md:flex w-40 lg:w-52 h-9 px-2.5 text-xs justify-between items-center bg-card hover:bg-muted/40 text-foreground border-border/80 hover:border-foreground/30 dark:border-border dark:hover:border-foreground/30 rounded-md shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer shrink-0",
          className
        )}
      >
        <div className="flex items-center gap-2 truncate">
          <Search className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
          <span className="text-muted-foreground group-hover:text-foreground text-xs font-normal truncate transition-colors">
            Search...
          </span>
        </div>
        <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border border-border/80 bg-muted/60 dark:bg-muted/40 px-1.5 font-mono text-[10px] font-semibold text-muted-foreground group-hover:text-foreground transition-colors shadow-2xs shrink-0">
          <span className="text-[11px] leading-none">⌘</span>
          <span className="leading-none">K</span>
        </kbd>
      </Button>

      {/* Mobile/Small Tablet Trigger (< md) */}
      <Button
        type="button"
        onClick={() => setOpen(true)}
        variant="outline"
        size="icon"
        className="flex md:hidden h-9 w-9 p-0 bg-card hover:bg-muted/50 border-border/80 text-foreground/80 hover:text-foreground cursor-pointer rounded-md shadow-2xs shrink-0"
        aria-label="Search"
      >
        <Search className="h-4 w-4" />
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <Command>
          <CommandInput placeholder="Type a command, page, or master data entity..." />

          <CommandList className="max-h-[340px]">
            <CommandEmpty>No results found.</CommandEmpty>

            <CommandGroup heading="Navigation & Requests">
              <CommandItem onSelect={() => navigateTo("/app")}>
                <LayoutDashboard className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Main Dashboard</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Workspace</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/requests")}>
                <FileText className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">All Requests</span>
                <span className="ml-auto text-[11px] text-muted-foreground">OMS</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/requests/mine")}>
                <FileText className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">My Requests</span>
                <span className="ml-auto text-[11px] text-muted-foreground">OMS</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/hr-review")}>
                <UserCheck className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">HR Review</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Approval</span>
              </CommandItem>
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading="Budget & Financials">
              <CommandItem onSelect={() => navigateTo("/app/budget")}>
                <Wallet className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Budget Control Center</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Finance</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/budget/dept-budget")}>
                <Layers className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Department Budgets</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Finance</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/budget/transactions")}>
                <Receipt className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Budget Transactions</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Audit</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/budget/master")}>
                <SlidersHorizontal className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Budget Master Setup</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Admin</span>
              </CommandItem>
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading="Operations & Talent">
              <CommandItem onSelect={() => navigateTo("/app/candidates")}>
                <Users className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Candidates Pipeline</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Recruitment</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/workforce")}>
                <UserPlus className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Workforce Management</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Staffing</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/vendors")}>
                <Store className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Vendors Directory</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Procurement</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/reports")}>
                <BarChart3 className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Analytics & Reports</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Insights</span>
              </CommandItem>
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading="Organization & Master Data">
              <CommandItem onSelect={() => navigateTo("/app/administration/master-data/organization")}>
                <Network className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Organization Structure (Tree Explorer)</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Master</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/administration/master-data/business-units")}>
                <Building2 className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Business Units</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Master</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/administration/master-data/departments")}>
                <Building2 className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Departments</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Master</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/administration/master-data/sections")}>
                <Building2 className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Sections</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Master</span>
              </CommandItem>
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading="Security & Administration">
              <CommandItem onSelect={() => navigateTo("/app/administration/users")}>
                <Users className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">User Management</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Security</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/administration/security-dashboard")}>
                <ShieldCheck className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Security Dashboard</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Security</span>
              </CommandItem>
              <CommandItem onSelect={() => navigateTo("/app/administration/security/settings")}>
                <Settings className="mr-2.5 h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground">Security Settings Admin</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Admin</span>
              </CommandItem>
            </CommandGroup>
          </CommandList>

          {/* Quick Keyboard Navigation Footer */}
          <div className="flex items-center justify-between border-t border-border/70 px-4 py-2 text-[11px] text-muted-foreground bg-muted/30 select-none">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <kbd className="rounded border border-border/80 bg-card px-1 py-0.5 font-mono text-[10px]">↑</kbd>
                <kbd className="rounded border border-border/80 bg-card px-1 py-0.5 font-mono text-[10px]">↓</kbd>
                <span>Navigate</span>
              </span>
              <span className="flex items-center gap-1">
                <kbd className="rounded border border-border/80 bg-card px-1.5 py-0.5 font-mono text-[10px]">↵</kbd>
                <span>Open</span>
              </span>
            </div>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border/80 bg-card px-1.5 py-0.5 font-mono text-[10px]">esc</kbd>
              <span>Close</span>
            </span>
          </div>
        </Command>
      </CommandDialog>
    </>
  )
}