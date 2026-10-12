"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { LineCard } from "./LineCard";
import { RequestLine } from "@/components/oms/requests/foundation/requisition.types";
import { ReapprovalRoute } from "@/components/oms/clarification/ReapprovalRoute";
import { FlagBadge } from "./FlagBadge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { calculateLineTotal, calculateRequestTotal } from "@/components/oms/requests/foundation/cost-helpers";
import { formatAmount } from "@/lib/money";
import { useRequisitionDemoStore } from "@/lib/requisition/demo/store";
import { RequisitionDetail } from "@/components/oms/requests/foundation/requisition.types";

export interface ReviewAndSendProps {
  lines: RequestLine[];
  title?: string;
  departmentName: string;
  location: string;
  fiscalYear: string;
}

export function ReviewAndSend({ lines, title, departmentName, location, fiscalYear }: ReviewAndSendProps) {
  const router = useRouter();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState("");

  const handleOpenConfirm = () => {
    setIdempotencyKey(`req-submit-${Date.now()}`);
    setIsConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    // Mock submission delay
    await new Promise(res => setTimeout(res, 1000));
    
    const newReqId = `req-${Date.now()}`;
    const newReq: RequisitionDetail = {
      id: newReqId,
      requestId: newReqId,
      requestNo: `OMS-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000).toString().padStart(4, "0")}`,
      requestorId: "usr-1",
      requestorName: "Current User",
      roleDetails: {} as any,
      title: title || lines[0]?.designation?.name || "Untitled Request",
      role: {
        workLocation: { label: location, code: "" },
        orgUnit: { name: departmentName, id: "" },
        fiscalYear,
      } as any,
      lines: lines.map(l => ({ ...l, status: "IN_PROGRESS" } as any)),
      status: "IN_PROGRESS",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      totals: { positions: totalPositions, positionsFilled: 0, estimatedBudget: totalAmount, overBudgetLines: isAnyLineOver ? 1 : 0 },
      route: routePreview as any,
      canAct: true,
    };
    
    useRequisitionDemoStore.getState().addRequisition(newReq);
    
    setIsSubmitting(false);
    setIsConfirmOpen(false);
    router.push(`/app/requests/${newReqId}?success=true`);
  };

  const overBudgetLines = lines.filter(l => l.commercials?.budgetLineId && l.commercials?.estimatedMonthlyRate /* mock logic */); // We will compute properly
  // For the mock, just use a dummy check:
  const isAnyLineOver = lines.some(l => (l as any).overBudget);
  
  const totalAmount = calculateRequestTotal({ lines } as any);

  const totalPositions = lines.reduce((acc, l) => acc + (l.commercials?.numberOfPeople || 1), 0);

  // Reapproval route preview mock
  const routePreview = [
    { stage: "LINE_MANAGER", label: "Line Manager", state: "UPCOMING", user: { name: "Fatima Al Hashimi" } },
    { stage: "HOD", label: "Department Head", state: "UPCOMING", user: { name: "Khalid Al Suwaidi" } },
    { stage: "HR", label: "HR", state: "UPCOMING", user: { name: "Aisha Al Nuaimi" } },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Review and send</h2>
        <p className="text-muted-foreground mt-1">Review your request before sending it for approval.</p>
      </div>

      <div className="p-6 rounded-xl border bg-surface space-y-4">
        <h3 className="font-bold text-lg border-b pb-2">Role Details</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-text-secondary font-medium">Request Title</div>
            <div className="font-bold mt-0.5">{title || "—"}</div>
          </div>
          <div>
            <div className="text-text-secondary font-medium">Department</div>
            <div className="font-bold mt-0.5">{departmentName}</div>
          </div>
          <div>
            <div className="text-text-secondary font-medium">Location</div>
            <div className="font-bold mt-0.5">{location}</div>
          </div>
          <div>
            <div className="text-text-secondary font-medium">Fiscal Year</div>
            <div className="font-bold mt-0.5">{fiscalYear}</div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-lg">Request Lines ({lines.length})</h3>
        {lines.map((line, idx) => (
          <div key={line.lineId || idx}>
            <LineCard 
              lineNo={line.lineNo || (idx + 1)}
              designationName={line.designation?.name}
              deploymentName={line.deployment?.name || "Deployment Model"}
              gradeCode={line.grade?.code || "—"}
              numberOfPositions={line.commercials?.numberOfPeople || line.numberOfPositions || 0}
              estimate={calculateLineTotal(line.commercials?.estimatedMonthlyRate || 0, line.assignment?.durationMonths || 12, line.commercials?.numberOfPeople || 1)}
              periodLabel={`${line.assignment?.durationMonths || 12} months`}
              isComplete={true}
              over={(line as any).overBudget}
            />
          </div>
        ))}
      </div>

      <div className="p-6 rounded-xl border bg-surface space-y-4">
        <h3 className="font-bold text-lg border-b pb-2">Approval Route</h3>
        <ReapprovalRoute route={routePreview} variant="after-submit" />
      </div>

      {isAnyLineOver && (
        <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg flex items-start gap-3">
          <FlagBadge />
          <div>
            <div className="font-bold text-warning-strong">Over budget</div>
            <div className="text-sm text-warning-strong mt-0.5">One or more lines exceed the available budget. This request will be flagged for additional review.</div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-4 pt-4 border-t">
        <Button variant="outline">Save draft</Button>
        <Button variant="primary" onClick={handleOpenConfirm}>Send for approval</Button>
      </div>

      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send for approval?</DialogTitle>
            <DialogDescription>
              Review the details below. This action will lock the lines and send them to the first approver.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-3 my-4 text-sm">
            <div className="flex justify-between border-b pb-2">
              <span className="text-text-secondary">Total Lines & Positions</span>
              <span className="font-bold">{lines.length} lines · {totalPositions} pos</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-text-secondary">Total Amount</span>
              <span className="font-bold">AED {formatAmount(totalAmount)}</span>
            </div>
            {isAnyLineOver && (
              <div className="flex justify-between border-b pb-2 text-warning-strong">
                <span className="flex items-center gap-2"><FlagBadge /> Over Budget</span>
                <span className="font-bold">Flagged for review</span>
              </div>
            )}
            <div className="flex justify-between border-b pb-2">
              <span className="text-text-secondary">First Approver</span>
              <span className="font-bold">Fatima Al Hashimi (Line Manager)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Deadline</span>
              <span className="font-bold">3 days</span>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsConfirmOpen(false)} disabled={isSubmitting}>Cancel</Button>
            <Button variant="primary" onClick={handleConfirmSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Sending..." : "Confirm & Send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
