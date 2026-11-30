"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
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
    return (
      <div key={node.orgUnitId} className="space-y-2" data-testid={`fa-unit-${node.orgUnitId}`}>
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3"
          style={{ marginLeft: `${Math.min(depth, 5) * 16}px` }}
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sm text-foreground">{node.name}</span>
              <Badge variant="outline" className="text-xs">{node.typeText}</Badge>
            </div>
            <p className="text-xs text-muted-foreground" data-testid={`fa-unit-status-${node.orgUnitId}`}>
              {node.own
                ? `Set directly: ${node.own.name}`
                : node.inherited
                  ? `From ${node.inherited.fromUnitName}: ${node.inherited.name}`
                  : "No functional area mapped"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={node.own?.jobFamilyId ?? ""}
              disabled={savingId === node.orgUnitId}
              onValueChange={(val) => void handleChange(node.orgUnitId, val)}
            >
              <SelectTrigger
                className="min-h-11 w-56"
                aria-label={`Functional area for ${node.name}`}
                data-testid={`fa-unit-select-${node.orgUnitId}`}
              >
                <SelectValue placeholder={node.inherited ? `Inherit (${node.inherited.name})` : "Choose functional area"} />
              </SelectTrigger>
              <SelectContent>
                {areas.map((a) => (
                  <SelectItem key={a.id} value={a.id} className="min-h-11">
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {node.own && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11"
                disabled={savingId === node.orgUnitId}
                data-testid={`fa-unit-clear-${node.orgUnitId}`}
                onClick={() => void handleChange(node.orgUnitId, null)}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
        {node.children.map((child) => renderNode(child, depth + 1))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Functional areas</h1>
        <p className="text-sm text-muted-foreground">
          Map departments and sections to functional areas. Sections inherit from their department unless set directly.
        </p>
      </div>

      <Card className="p-4 space-y-3" data-testid="functional-areas-tree">
        {loading ? (
          <div className="space-y-2" data-testid="functional-areas-loading">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : loadError ? (
          <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center" data-testid="functional-areas-error">
            <p className="text-sm text-destructive">{loadError}</p>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => void loadAll()}>
              Try again
            </Button>
          </div>
        ) : units.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center" data-testid="functional-areas-empty">
            No departments or sections are set up yet.
          </p>
        ) : (
          units.map((u) => renderNode(u, 0))
        )}
      </Card>
    </div>
  );
}
