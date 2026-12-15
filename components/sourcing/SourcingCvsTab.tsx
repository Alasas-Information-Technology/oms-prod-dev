"use client";

import { useState, useEffect } from "react";
import { Download, AlertCircle } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SourcingCandidateItem } from "@/lib/sourcing/types";
import { getCaseCandidates } from "@/lib/sourcing/api";
import { formatSourcingDate } from "@/lib/sourcing/date-utils";
import { useAuth } from "@/context/AuthContext";
import { userHasPermission } from "@/lib/navigation/internal-nav";

interface SourcingCvsTabProps {
  caseId: string;
}

export function SourcingCvsTab({ caseId }: SourcingCvsTabProps) {
  const { user } = useAuth();
  const [candidates, setCandidates] = useState<SourcingCandidateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setError(null);
        const data = await getCaseCandidates(caseId);
        if (active) {
          setCandidates(data);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (active) {
          const errorObj = err as { response?: { data?: { message?: string } } };
          setError(errorObj?.response?.data?.message || "Failed to load candidate CVs.");
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [caseId]);

  if (loading) {
    return (
      <div className="p-12 text-center text-xs text-[var(--text-muted)] border border-[var(--border)] rounded-xl bg-[var(--surface)]">
        Loading candidates...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-xs font-medium text-[var(--danger)] flex items-start gap-2">
        <AlertCircle className="size-4 shrink-0 mt-0.5" />
        <span>{error}</span>
      </div>
    );
  }

  // Masking Rule M1: Vendor column is ONLY rendered if the API response actually returns vendor data
  const hasVendorColumn = userHasPermission(user?.permissions ?? [], "SOURCING_VIEW_ALL") && candidates.some((c) => c.vendor != null);

  if (candidates.length === 0) {
    return (
      <div className="p-12 text-center text-sm text-[var(--text-secondary)] border border-[var(--border)] rounded-xl bg-[var(--surface)]">
        No candidate CVs received yet. When agencies submit candidates, they will appear here.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-[var(--surface-2)]/60">
            <TableRow className="border-b border-[var(--border)] hover:bg-transparent">
              <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                Reference
              </TableHead>
              <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                Candidate name
              </TableHead>
              <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                Nationality
              </TableHead>
              {hasVendorColumn && (
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Vendor
                </TableHead>
              )}
              <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                Experience / Notice
              </TableHead>
              <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                Submitted
              </TableHead>
              <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                Status
              </TableHead>
              <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4 text-right">
                CV file
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {candidates.map((c) => {
              return (
                <TableRow
                  key={c.candidateId}
                  className="border-b border-[var(--border)]/70 hover:bg-[var(--surface-2)]/40 transition-colors"
                >
                  {/* Reference */}
                  <TableCell className="py-3 px-4 font-mono text-xs font-semibold text-[var(--primary-dark)]">
                    {c.candidateRef}
                  </TableCell>

                  {/* Candidate Name & Duplicate Flag */}
                  <TableCell className="py-3 px-4">
                    <span className="font-medium text-sm text-[var(--text-primary)] block">
                      {c.fullName}
                    </span>
                    {c.duplicateOfRef && (
                      <span className="text-[11px] font-medium text-[var(--warning)] flex items-center gap-1 mt-0.5">
                        <AlertCircle className="size-3 shrink-0" />
                        Possible duplicate of {c.duplicateOfRef} ({c.duplicateBasisText || "matched"})
                      </span>
                    )}
                  </TableCell>

                  {/* Nationality */}
                  <TableCell className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                    {c.nationality.name}
                  </TableCell>

                  {/* Vendor (M1: Only shown if returned by API) */}
                  {hasVendorColumn && (
                    <TableCell className="py-3 px-4 text-xs">
                      {c.vendor ? (
                        <>
                          <span className="font-medium text-[var(--text-primary)] block">
                            {c.vendor.name}
                          </span>
                          <span className="text-[var(--text-muted)] text-[11px]">
                            {c.vendor.code}
                          </span>
                        </>
                      ) : (
                        <span className="text-[var(--text-muted)]">—</span>
                      )}
                    </TableCell>
                  )}

                  {/* Experience & Notice */}
                  <TableCell className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                    <div>{c.yearsExperience != null ? `${c.yearsExperience} yrs exp` : "—"}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {c.noticePeriodDays != null ? `${c.noticePeriodDays}d notice` : "Immediate"}
                    </div>
                  </TableCell>

                  {/* Submitted Date */}
                  <TableCell className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                    {formatSourcingDate(c.submittedAt)}
                  </TableCell>

                  {/* Status */}
                  <TableCell className="py-3 px-4">
                    {c.status === "SUBMITTED" ? (
                      <Badge className="bg-[var(--success)]/10 text-[var(--success)] border border-[var(--success)]/30 font-medium text-xs py-0.5 px-2">
                        Submitted
                      </Badge>
                    ) : c.status === "WITHDRAWN" ? (
                      <Badge variant="outline" className="border-[var(--border)] text-[var(--text-muted)] text-xs py-0.5 px-2">
                        Withdrawn
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-[var(--border)] text-[var(--text-muted)] text-xs py-0.5 px-2">
                        {c.status}
                      </Badge>
                    )}
                  </TableCell>

                  {/* File Download */}
                  <TableCell className="py-3 px-4 text-right">
                    {c.file?.purged ? (
                      <span className="text-xs text-[var(--text-muted)] italic">
                        File deleted under the retention rule
                      </span>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="min-h-[36px] text-xs font-medium"
                      >
                        <a
                          href={`/api/sourcing/candidates/${c.candidateId}/file`}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Download className="size-3.5 mr-1.5" />
                          <span>Download CV</span>
                        </a>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
