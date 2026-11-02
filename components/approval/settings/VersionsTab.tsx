"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProcessVersionHistoryItem } from "@/lib/approval";
import {
  History,
  GitCompare,
  User,
  Calendar,
  FileText,
  CheckCircle2,
  Clock,
  ArrowRight,
} from "lucide-react";

interface VersionsTabProps {
  versions: ProcessVersionHistoryItem[];
  onOpenCompare: (versionA?: number, versionB?: number) => void;
}

export function VersionsTab({ versions, onOpenCompare }: VersionsTabProps) {
  const [selectedForCompare, setSelectedForCompare] = useState<number[]>([]);

  const handleToggleSelect = (verNo: number) => {
    if (selectedForCompare.includes(verNo)) {
      setSelectedForCompare(selectedForCompare.filter((v) => v !== verNo));
    } else {
      if (selectedForCompare.length >= 2) {
        setSelectedForCompare([selectedForCompare[1], verNo]);
      } else {
        setSelectedForCompare([...selectedForCompare, verNo]);
      }
    }
  };

  const currentPublished = versions.find((v) => v.status === "PUBLISHED");
  const previousVersion = versions.find((v) => v.status === "RETIRED");

  return (
    <div className="space-y-6">
      {/* Header and Quick Compare Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-xl border border-border bg-card shadow-xs">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <History className="size-5 text-primary" />
            Immutable Version Audit Trail
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Every publish event produces an immutable version snapshot with an obligatory change note.
            Running workflows remain pinned to the version active at the time of their submission.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedForCompare.length === 2 ? (
            <Button
              variant="default"
              size="default"
              onClick={() =>
                onOpenCompare(selectedForCompare[0], selectedForCompare[1])
              }
              className="min-h-[44px] px-4 cursor-pointer"
            >
              <GitCompare className="size-4 mr-2" />
              Compare v{selectedForCompare[0]} vs v{selectedForCompare[1]}
            </Button>
          ) : currentPublished && previousVersion ? (
            <Button
              variant="outline"
              size="default"
              onClick={() =>
                onOpenCompare(previousVersion.versionNo, currentPublished.versionNo)
              }
              className="min-h-[44px] px-4 cursor-pointer"
            >
              <GitCompare className="size-4 mr-2" />
              Compare Latest (v{previousVersion.versionNo} vs v{currentPublished.versionNo})
            </Button>
          ) : (
            <Button
              variant="outline"
              size="default"
              onClick={() => onOpenCompare(1, 1)}
              className="min-h-[44px] px-4 cursor-pointer"
            >
              <GitCompare className="size-4 mr-2" />
              Compare Versions
            </Button>
          )}
        </div>
      </div>

      {/* Versions Table / Card List */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-2/60 text-xs font-semibold text-muted-foreground">
                <th className="py-3.5 px-4 w-12 text-center">Select</th>
                <th className="py-3.5 px-4">Version</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Published When</th>
                <th className="py-3.5 px-4">Published By</th>
                <th className="py-3.5 px-4 min-w-[280px]">Change Note / Rationale</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {versions.map((ver) => {
                const isSelected = selectedForCompare.includes(ver.versionNo);
                const isPublished = ver.status === "PUBLISHED";

                return (
                  <tr
                    key={ver.processVersionId || ver.versionNo}
                    className={`hover:bg-surface-2/30 transition-colors ${
                      isSelected ? "bg-primary/5" : ""
                    }`}
                  >
                    {/* Checkbox for compare */}
                    <td className="py-4 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(ver.versionNo)}
                        className="size-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                        aria-label={`Select version ${ver.versionNo} for comparison`}
                      />
                    </td>

                    {/* Version Badge */}
                    <td className="py-4 px-4 font-bold text-foreground">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold font-mono">
                          v{ver.versionNo}
                        </span>
                        {isPublished && (
                          <span className="flex size-2 rounded-full bg-success ring-4 ring-success/20" />
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-4 px-4">
                      <Badge
                        variant={isPublished ? "default" : "secondary"}
                        className="text-xs font-semibold"
                      >
                        {ver.status}
                      </Badge>
                    </td>

                    {/* Published When */}
                    <td className="py-4 px-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5 font-medium text-foreground">
                        <Calendar className="size-3.5 text-muted-foreground" />
                        {ver.publishedAt
                          ? new Date(ver.publishedAt).toLocaleString(undefined, {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Active / Seeded"}
                      </div>
                    </td>

                    {/* Published By */}
                    <td className="py-4 px-4 text-xs">
                      <div className="flex items-center gap-1.5 font-medium text-foreground">
                        <User className="size-3.5 text-primary" />
                        <span>{ver.publishedByName || "System Administrator"}</span>
                      </div>
                    </td>

                    {/* Change Note */}
                    <td className="py-4 px-4 text-xs text-foreground/90">
                      <div className="flex items-start gap-1.5">
                        <FileText className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
                        <span className="italic leading-relaxed">
                          &ldquo;{ver.changeNote || "Initial workflow setup and default routing configuration."}&rdquo;
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const other = isPublished ? (previousVersion?.versionNo || 1) : (currentPublished?.versionNo || 1);
                          onOpenCompare(ver.versionNo, other);
                        }}
                        className="text-xs font-semibold text-primary hover:text-primary-dark cursor-pointer min-h-[36px]"
                      >
                        <GitCompare className="size-3.5 mr-1" />
                        Compare
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
