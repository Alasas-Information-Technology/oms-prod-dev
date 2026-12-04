"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CornerDownRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsHeading, settingsWorkspaceClass } from "@/components/oms/settings/SettingsWorkspace";
import {
  getCatalog,
  getFunctionalAreaUnits,
  readApiError,
  setUnitFunctionalArea,
} from "@/lib/request-flow/api";
import type { AreaOption, FunctionalAreaTreeNode } from "@/lib/request-flow/types";

export default function FunctionalAreasSettingsPage() {
  const [units, setUnits] = useState<FunctionalAreaTreeNode[]>([]);
  const [areas, setAreas] = useState<AreaOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const areasLoadedRef = useRef(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [treeRes, catRes] = await Promise.all([
        getFunctionalAreaUnits(),
        !areasLoadedRef.current ? getCatalog() : Promise.resolve(null),
      ]);
      setUnits(treeRes.units);
      if (catRes) {
        areasLoadedRef.current = true;
        setAreas(catRes.functionalAreas ?? catRes.areas ?? []);
      }
    } catch (err) {
      setLoadError("Couldn't load the organisation units. Try again.");
      toast.error(readApiError(err).message ?? "Couldn't load the organisation units. Try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleChange(orgUnitId: string, jobFamilyId: string | null) {
    setSavingId(orgUnitId);
    try {
      await setUnitFunctionalArea(orgUnitId, jobFamilyId);
      toast.success(jobFamilyId ? "Functional area updated." : "Mapping cleared.");
      await loadAll();
    } catch (err) {
      toast.error(readApiError(err).message ?? "Could not update mapping.");
    } finally {
      setSavingId(null);
    }
  }

  function renderNode(node: FunctionalAreaTreeNode, depth = 0) {
    const isSaving = savingId === node.orgUnitId;

    return (
      <li key={node.orgUnitId} data-testid={`fa-unit-${node.orgUnitId}`}>
        <div className="grid min-w-0 gap-3 border-b border-border px-4 py-3 sm:grid-cols-[minmax(0,1fr)_clamp(16rem,28%,28rem)] sm:items-center sm:px-5">
          <div
            className="flex min-w-0 items-start gap-2"
            style={{ paddingInlineStart: `${Math.min(depth, 4) * 12}px` }}
          >
            {depth > 0 && <CornerDownRight aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="break-words text-sm font-semibold text-foreground">{node.name}</span>
                {node.typeText !== node.name && <span className="text-xs text-muted-foreground">{node.typeText}</span>}
              </div>
              <p className="break-words text-xs text-muted-foreground" data-testid={`fa-unit-status-${node.orgUnitId}`}>
                {node.own
                  ? `Set directly: ${node.own.name}`
                  : node.inherited
                    ? `From ${node.inherited.fromUnitName}: ${node.inherited.name}`
                    : "No functional area mapped"}
              </p>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <Select
              value={node.own?.jobFamilyId ?? ""}
              disabled={loading || savingId !== null || Boolean(loadError)}
              onValueChange={(val) => void handleChange(node.orgUnitId, val)}
            >
              <SelectTrigger
                size="md"
                className="min-h-11 min-w-0 flex-1 bg-background shadow-none sm:min-h-0"
                aria-label={`Functional area for ${node.name}`}
                data-testid={`fa-unit-select-${node.orgUnitId}`}
              >
                <SelectValue placeholder={node.inherited ? `Inherit (${node.inherited.name})` : "Choose functional area"} />
              </SelectTrigger>
              <SelectContent>
                {areas.map((area) => (
                  <SelectItem key={area.id} value={area.id} className="min-h-11">
                    {area.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {node.own && (
              <Button
                type="button"
                variant="outline"
                className="min-h-11 sm:min-h-0"
                aria-label={`Clear functional area for ${node.name}`}
                disabled={loading || savingId !== null || Boolean(loadError)}
                data-testid={`fa-unit-clear-${node.orgUnitId}`}
                onClick={() => void handleChange(node.orgUnitId, null)}
              >
                Clear
              </Button>
            )}
            {isSaving && (
              <span role="status" className="flex shrink-0 items-center">
                <Loader2 aria-hidden="true" className="size-4 text-muted-foreground motion-safe:animate-spin" />
                <span className="sr-only">Updating functional area for {node.name}</span>
              </span>
            )}
          </div>
        </div>
        {node.children.length > 0 && (
          <ul role="list">{node.children.map((child) => renderNode(child, depth + 1))}</ul>
        )}
      </li>
    );
  }

  return (
    <div className={settingsWorkspaceClass}>
      <SettingsHeading
        title="Functional areas"
        description="Map departments and sections to functional areas. Sections inherit from their department unless set directly."
      />

      <Card surface="bordered" padding="none" className="min-w-0 gap-0 overflow-hidden rounded-xl bg-card" data-testid="functional-areas-tree">
        <div className="grid gap-3 border-b border-border bg-muted/30 px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground sm:grid-cols-[minmax(0,1fr)_clamp(16rem,28%,28rem)] sm:px-5">
          <span>Organisation unit</span>
          <span className="hidden sm:block">Functional area</span>
        </div>
        {loadError && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5" data-testid="functional-areas-error">
            <p className="text-sm text-destructive">{loadError}</p>
            <Button type="button" variant="outline" className="min-h-11 sm:min-h-0" onClick={() => void loadAll()}>
              Try again
            </Button>
          </div>
        )}
        {loading && units.length > 0 && !savingId && (
          <p role="status" className="px-4 py-2 text-xs text-muted-foreground sm:px-5">Refreshing organisation units…</p>
        )}
        {loading && units.length === 0 ? (
          <div role="status" className="space-y-2 p-4 sm:px-5" data-testid="functional-areas-loading">
            <span className="sr-only">Loading organisation units</span>
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : units.length > 0 ? (
          <ul role="list" aria-label="Organisation units" className="[&>li:last-child]:-mb-px">
            {units.map((unit) => renderNode(unit))}
          </ul>
        ) : !loadError && (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground" data-testid="functional-areas-empty">
            No departments or sections are set up yet.
          </p>
        )}
      </Card>
    </div>
  );
}
