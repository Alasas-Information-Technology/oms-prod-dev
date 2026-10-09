"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  ReqButton, 
  ReqInput, 
  ReqSelect, 
  ReqStatusBadge, 
  ReqBanner 
} from "@/components/oms/requests/ui/req-components";
import { 
  listRequests, 
  listPendingLinesForUser,
  pendingCountForUser
} from "@/components/oms/requests/foundation/requisition.mock";
import { ResourceRequest } from "@/components/oms/requests/foundation/requisition.types";
import { Search, ChevronRight, AlertCircle, Plus } from "lucide-react";
import { useRequisitionDevRole, RequisitionDevRoleProvider, REQUISITION_DEV_PERSONAS, RequisitionDevRole } from "@/components/oms/requests/foundation/requisition-dev-role.context";
import { cn } from "@/lib/utils";
import { calculateRequestTotal } from "@/components/oms/requests/foundation/cost-helpers";

// Dev Role Switcher
function DevRoleSwitcher() {
  const { role, persona, setRole } = useRequisitionDevRole();
  const [pending, setPending] = useState(0);

  useEffect(() => {
    pendingCountForUser(persona.id, role).then(setPending);
  }, [role, persona.id]);

  if (process.env.NODE_ENV !== "development") return null;

  return (
    <div className="bg-[#1C2042] text-white text-[14px] px-4 py-2 flex items-center justify-between z-50 print:hidden sticky top-0">
      <div className="flex items-center gap-4">
        <span className="font-bold uppercase tracking-wider text-[12px] opacity-70">Dev Persona</span>
        <span>{persona.name} ({persona.title})</span>
        {pending > 0 && <span className="bg-red-500 text-white text-[11px] font-bold px-2 py-0.5 rounded-full">{pending} pending</span>}
      </div>
      <div className="flex items-center gap-2">
        <span className="opacity-70">Switch:</span>
        <select 
          className="bg-white/10 text-white rounded px-2 py-1 outline-none border-none text-[14px]"
          value={role}
          onChange={(e) => setRole(e.target.value as RequisitionDevRole)}
        >
          {Object.entries(REQUISITION_DEV_PERSONAS).map(([key, p]) => (
            <option key={key} value={key} className="text-black">{p.name} ({key})</option>
          ))}
        </select>
      </div>
    </div>
  );
}

function PageContent() {
  const router = useRouter();
  const { persona, role } = useRequisitionDevRole();
  const [tab, setTab] = useState<"mine" | "waiting" | "all">("mine");
  
  const [requests, setRequests] = useState<ResourceRequest[]>([]);
  const [pendingLines, setPendingLines] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [deptFilter, setDeptFilter] = useState("All departments");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [allReqs, pending] = await Promise.all([
        listRequests(),
        listPendingLinesForUser(persona.id, role)
      ]);
      setRequests(allReqs.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()));
      setPendingLines(pending);
    } catch (err: any) {
      setError(err.message || "Failed to load requests.");
    } finally {
      setLoading(false);
    }
  }, [persona.id, role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Filtering
  const filteredRequests = requests.filter(req => {
    // RBAC mock filter
    if (tab === "mine" && req.requestorId !== persona.id) return false;
    if (tab === "all" && role === "REQUESTOR" && req.requestorId !== persona.id) return false; // Requestor only sees own
    
    // Search filter
    if (search) {
      const s = search.toLowerCase();
      if (!req.requestNo.toLowerCase().includes(s) && !req.roleDetails.jobTitle.toLowerCase().includes(s)) return false;
    }
    
    // Status filter
    if (statusFilter !== "All statuses" && req.status.toLowerCase() !== statusFilter.toLowerCase()) return false;
    
    return true;
  });

  const filteredLines = pendingLines.filter(pl => {
    if (search) {
      const s = search.toLowerCase();
      if (!pl.reqNo.toLowerCase().includes(s) && !pl.jobTitle.toLowerCase().includes(s)) return false;
    }
    return true;
  });

  const formatAED = (val: number) => val.toLocaleString('en-AE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const getStatusProps = (st: string) => {
    switch (st) {
      case "DRAFT": return { status: "draft" as const, label: "Draft" };
      case "PENDING_DEPT_APPROVAL": return { status: "warning" as const, label: "Waiting for department" };
      case "PENDING_HR_APPROVAL": return { status: "warning" as const, label: "Waiting for HR" };
      case "RETURNED_BY_DEPT":
      case "RETURNED_BY_HR": return { status: "accent" as const, label: "Returned for changes" };
      case "DEPT_APPROVED": return { status: "info" as const, label: "Department Approved" };
      case "HR_APPROVED": return { status: "success" as const, label: "Approved" };
      case "REJECTED_BY_DEPT":
      case "REJECTED_BY_HR": return { status: "danger" as const, label: "Declined" };
      case "WITHDRAWN": return { status: "draft" as const, label: "Withdrawn" };
      case "IN_PROGRESS": return { status: "info" as const, label: "In Progress" };
      case "COMPLETED": return { status: "success" as const, label: "Completed" };
      case "CLOSED": return { status: "draft" as const, label: "Closed" };
      default: return { status: "draft" as const, label: st };
    }
  };

  return (
    <div className="bg-background min-h-screen text-foreground font-sans antialiased flex flex-col relative">
      <DevRoleSwitcher />

      <main className="flex-1 w-full px-4 py-6 md:px-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Resource Requests</h1>
            <p className="text-muted-foreground mt-2">Everything you have asked for, and everything waiting for you.</p>
          </div>
          <ReqButton variant="primary" className="shrink-0" onClick={() => alert('New request flow placeholder')}>
            <Plus className="w-4 h-4 mr-2" />
            Create resource request
          </ReqButton>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-6 border-b mb-6">
          <button 
            className={cn("pb-3 text-sm font-semibold transition-colors relative", tab === "mine" ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
            onClick={() => setTab("mine")}
          >
            My requests
            {tab === "mine" && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-t-full" />}
          </button>
          <button 
            className={cn("pb-3 text-sm font-semibold transition-colors relative flex items-center gap-2", tab === "waiting" ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
            onClick={() => setTab("waiting")}
          >
            Waiting for me
            {pendingLines.length > 0 && (
              <span className="bg-destructive text-destructive-foreground text-[10px] px-1.5 py-0.5 rounded-full">{pendingLines.length}</span>
            )}
            {tab === "waiting" && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-t-full" />}
          </button>
          <button 
            className={cn("pb-3 text-sm font-semibold transition-colors relative", tab === "all" ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
            onClick={() => setTab("all")}
          >
            All requests
            {tab === "all" && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-t-full" />}
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1 max-w-[300px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <ReqInput 
              placeholder="Search requests..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="w-[180px]">
            <ReqSelect 
              value={statusFilter} 
              options={["All statuses", "Draft", "In Progress", "Completed", "Closed"]} 
            />
          </div>
          <div className="w-[200px]">
            <ReqSelect 
              value={deptFilter} 
              options={["All departments", "Human Resources", "Digital Security"]} 
            />
          </div>
        </div>

        {/* Content Area */}
        {loading ? (
          <div className="flex flex-col items-center justify-center p-20 border rounded-xl shadow-sm bg-card">
            <p className="text-sm font-medium text-muted-foreground animate-pulse">Loading your requests...</p>
          </div>
        ) : error ? (
          <ReqBanner type="danger" title="Something went wrong">
            <p className="text-sm mt-1">{error}</p>
            <ReqButton variant="secondary" onClick={loadData} className="mt-4">Try again</ReqButton>
          </ReqBanner>
        ) : tab === "waiting" ? (
          // Waiting for me lines list
          filteredLines.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-20 border rounded-xl shadow-sm bg-card text-center">
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
                <Search className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold mb-1">You're all caught up!</h3>
              <p className="text-sm text-muted-foreground max-w-[300px]">There are no lines waiting for your approval right now.</p>
            </div>
          ) : (
            <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[1000px] text-sm">
                  <thead>
                    <tr className="bg-muted/50 border-b text-muted-foreground whitespace-nowrap">
                      <th className="py-3 px-4 font-medium">Request</th>
                      <th className="py-3 px-4 font-medium">Job Title</th>
                      <th className="py-3 px-4 font-medium">Line</th>
                      <th className="py-3 px-4 font-medium">Department</th>
                      <th className="py-3 px-4 font-medium">People</th>
                      <th className="py-3 px-4 font-medium text-right">Total (AED)</th>
                      <th className="py-3 px-4 font-medium">Waiting</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredLines.map((pl, idx) => {
                      const total = pl.line.commercials.numberOfPeople * pl.line.commercials.estimatedMonthlyRate * pl.line.assignment.durationMonths;
                      return (
                        <tr 
                          key={`${pl.reqId}-${pl.line.lineNo}-${idx}`} 
                          className="hover:bg-muted/50 transition-colors cursor-pointer group"
                          onClick={() => router.push(`/app/requests/${pl.reqId}?line=${pl.line.lineNo}`)}
                        >
                          <td className="py-3 px-4 font-medium text-primary group-hover:underline">{pl.reqNo}</td>
                          <td className="py-3 px-4 font-medium text-foreground">{pl.jobTitle}</td>
                          <td className="py-3 px-4 text-muted-foreground">{pl.line.lineNo}</td>
                          <td className="py-3 px-4 text-muted-foreground">{pl.line.assignment.departmentOrgUnitId}</td>
                          <td className="py-3 px-4 text-muted-foreground">{pl.line.commercials.numberOfPeople}</td>
                          <td className="py-3 px-4 text-right font-medium text-foreground">{formatAED(total)}</td>
                          <td className="py-3 px-4">
                            <span className="text-destructive font-medium">{pl.daysWaiting} days</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : (
          // My Requests / All Requests list
          filteredRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-20 border rounded-xl shadow-sm bg-card text-center">
              <h3 className="text-lg font-semibold mb-1">You have no resource requests yet.</h3>
              <p className="text-sm text-muted-foreground max-w-[300px] mb-6">Start the process by building your first resource request.</p>
              <ReqButton variant="primary" onClick={() => alert('Create route placeholder')}>Create your first one</ReqButton>
            </div>
          ) : (
            <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[1000px] text-sm">
                  <thead>
                    <tr className="bg-muted/50 border-b text-muted-foreground whitespace-nowrap">
                      <th className="py-3 px-4 font-medium">Request</th>
                      <th className="py-3 px-4 font-medium">Job Title</th>
                      <th className="py-3 px-4 font-medium">Lines</th>
                      <th className="py-3 px-4 font-medium">People</th>
                      <th className="py-3 px-4 font-medium text-right">Total (AED)</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium">Last updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredRequests.map(req => {
                      const totalLines = req.lines.length;
                      const totalPeople = req.lines.reduce((acc, l) => acc + l.commercials.numberOfPeople, 0);
                      const totalAED = calculateRequestTotal(req.lines);
                      const st = getStatusProps(req.status);

                      return (
                        <tr 
                          key={req.id} 
                          className="hover:bg-muted/50 transition-colors cursor-pointer group"
                          onClick={() => router.push(`/app/requests/${req.id}`)}
                        >
                          <td className="py-3 px-4 font-medium text-primary group-hover:underline">{req.requestNo}</td>
                          <td className="py-3 px-4 font-medium text-foreground truncate max-w-[250px]">{req.roleDetails.jobTitle}</td>
                          <td className="py-3 px-4 text-muted-foreground">{totalLines}</td>
                          <td className="py-3 px-4 text-muted-foreground">{totalPeople}</td>
                          <td className="py-3 px-4 text-right font-medium text-foreground">{formatAED(totalAED)}</td>
                          <td className="py-3 px-4"><ReqStatusBadge status={st.status} label={st.label} /></td>
                          <td className="py-3 px-4 text-muted-foreground">{formatDate(req.updatedAt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}
      </main>
    </div>
  );
}

export default function ResourceRequestsPage() {
  return (
    <RequisitionDevRoleProvider>
      <PageContent />
    </RequisitionDevRoleProvider>
  );
}
