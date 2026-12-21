'use client';

import * as React from 'react';
import { Check, ChevronDown, History, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getEmployeeVersions, type EmployeeVersionItem } from '@/lib/api/employees';
import { formatDateTime } from '@/lib/datetime';
import { cn } from '@/components/ui/utils';

export interface VersionButtonMenuProps {
  employeeId: string;
  currentVersionNo: number;
  viewingVersionNo?: number;
  isCurrentVersion: boolean;
  canViewHistory?: boolean;
  onSelectVersion: (versionNo?: number) => void;
  onOpenAllVersions?: () => void;
  compact?: boolean;
  className?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function VersionButtonMenu({
  employeeId,
  currentVersionNo,
  viewingVersionNo,
  isCurrentVersion,
  canViewHistory = true,
  onSelectVersion,
  onOpenAllVersions,
  compact = false,
  className,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: VersionButtonMenuProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;
  const [loading, setLoading] = React.useState(false);
  const [versions, setVersions] = React.useState<EmployeeVersionItem[]>([]);
  const [loaded, setLoaded] = React.useState(false);

  // Fetch last 10 versions on demand or when opening
  const fetchRecentVersions = React.useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const res = await getEmployeeVersions(employeeId, 1, 10);
      if (res && Array.isArray(res.items)) {
        setVersions(res.items.slice(0, 10));
      }
    } catch {
      // Fallback empty versions list
      setVersions([]);
    } finally {
      setLoaded(true);
      setLoading(false);
    }
  }, [employeeId]);

  // Fetch versions when the menu is open (including defaultOpen), so the header paints sooner on closed menus.
  React.useEffect(() => {
    if (isOpen && !loaded) {
      fetchRecentVersions();
    }
  }, [isOpen, loaded, fetchRecentVersions]);

  // If low privilege user, NO version menu is rendered (TASK 1)
  if (!canViewHistory) {
    return (
      <span
        data-testid="version-badge-static"
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md border border-border/80 bg-muted/40 px-2.5 py-1 text-xs font-mono font-medium tabular-nums text-muted-foreground',
          compact && 'h-7 px-2 text-[11px]',
          className
        )}
      >
        <History className="size-3 text-muted-foreground" aria-hidden="true" />
        <span>Version {viewingVersionNo ?? currentVersionNo}</span>
      </span>
    );
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!isControlled) {
      setUncontrolledOpen(nextOpen);
    }
    controlledOnOpenChange?.(nextOpen);
    if (nextOpen && !loaded) {
      fetchRecentVersions();
    }
  };

  const activeViewingNo = viewingVersionNo ?? currentVersionNo;

  return (
    <DropdownMenu open={isOpen} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn(
            'gap-1.5 font-mono text-xs font-medium tabular-nums shadow-2xs',
            compact ? 'h-7 min-h-[28px] px-2 text-[11px]' : 'h-9 min-h-[36px]',
            className
          )}
          data-testid="version-button-menu-trigger"
          aria-label={`Version ${activeViewingNo}${isCurrentVersion ? ' · Current' : ''}`}
        >
          <History className="size-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
          <span>Version {activeViewingNo}</span>
          {isCurrentVersion && (
            <span className="text-[11px] text-muted-foreground font-sans">· Current</span>
          )}
          <ChevronDown className="size-3 text-muted-foreground ms-0.5 shrink-0" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-72 max-w-[90vw] p-1.5"
        data-testid="version-menu-content"
      >
        {/* 1. Current Option */}
        <DropdownMenuItem
          onClick={() => {
            onSelectVersion(undefined);
            if (!isControlled) setUncontrolledOpen(false);
            controlledOnOpenChange?.(false);
          }}
          className="flex items-center justify-between py-2 cursor-pointer font-medium text-xs"
          data-testid="version-menu-current-item"
        >
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold text-foreground">Current</span>
            <span className="text-[11px] text-muted-foreground">Always displays the latest version</span>
          </div>
          {isCurrentVersion && (
            <Check className="size-4 text-primary shrink-0 ms-2" aria-hidden="true" />
          )}
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-1.5" />

        {/* 2. Last 10 Versions */}
        <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Recent versions
        </DropdownMenuLabel>

        {loading && !loaded ? (
          <div className="flex items-center justify-center py-4 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin me-2" aria-hidden="true" />
            <span>Loading versions...</span>
          </div>
        ) : versions.length > 0 ? (
          <div className="max-h-60 overflow-y-auto space-y-0.5">
            {versions.map((item) => {
              const isSelected = !isCurrentVersion && activeViewingNo === item.version;
              const formattedDate = formatDateTime(item.recordedAt) || item.effectiveFrom;
              const actorLabel = item.actor?.fullName || item.actor?.userId || 'System';

              return (
                <DropdownMenuItem
                  key={item.version}
                  onClick={() => {
                    onSelectVersion(item.version);
                    if (!isControlled) setUncontrolledOpen(false);
                    controlledOnOpenChange?.(false);
                  }}
                  className={cn(
                    'flex items-center justify-between py-2 cursor-pointer text-xs rounded-lg',
                    isSelected && 'bg-primary/10 font-medium'
                  )}
                  data-testid={`version-menu-item-${item.version}`}
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-foreground">
                        Version {item.version}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground truncate">
                      <span>{formattedDate}</span>
                      <span>·</span>
                      <span className="truncate">{actorLabel}</span>
                    </div>
                  </div>

                  {isSelected && (
                    <Check className="size-4 text-primary shrink-0 ms-2" aria-hidden="true" />
                  )}
                </DropdownMenuItem>
              );
            })}
          </div>
        ) : (
          <div className="px-2 py-3 text-xs text-muted-foreground italic">
            No previous versions available
          </div>
        )}

        <DropdownMenuSeparator className="my-1.5" />

        {/* 3. All Versions (navigates to History tab) */}
        {onOpenAllVersions && (
          <DropdownMenuItem
            onClick={() => {
              onOpenAllVersions();
              if (!isControlled) setUncontrolledOpen(false);
              controlledOnOpenChange?.(false);
            }}
            className="flex items-center gap-2 py-2 cursor-pointer font-medium text-xs text-primary hover:text-primary"
            data-testid="version-menu-all-versions-item"
          >
            <History className="size-4 text-primary shrink-0" aria-hidden="true" />
            <span>All versions</span>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

