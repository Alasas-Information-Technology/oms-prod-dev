"use client";

import * as React from "react";
import {
  Baby,
  Briefcase,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Hash,
  Info,
  MoreHorizontal,
  Send,
  Stethoscope,
  TreePalm,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";
import {
  addMonths,
  differenceInCalendarDays,
  eachDayOfInterval,
  format,
  getDay,
  getDaysInMonth,
  isAfter,
  isBefore,
  isSameDay,
  isToday,
  isWeekend,
  startOfMonth,
  startOfToday,
  subMonths,
} from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  PageBarBreadcrumbs,
  usePageBarDispatch,
} from "@/components/ui/layouts/page-bar-context";
import { cn } from "@/lib/utils";

// =====================================================
// DATA & TYPES
// =====================================================

interface LeaveTypeOption {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  iconBg: string;
}

const LEAVE_TYPES: LeaveTypeOption[] = [
  {
    id: "annual",
    name: "Annual Leave",
    description: "Rest and recharge",
    icon: TreePalm,
    color: "text-blue-600",
    iconBg: "bg-sky-50",
  },
  {
    id: "sick",
    name: "Sick Leave",
    description: "For your well-being",
    icon: Stethoscope,
    color: "text-blue-600",
    iconBg: "bg-blue-50",
  },
  {
    id: "personal",
    name: "Personal Leave",
    description: "Personal matters",
    icon: User,
    color: "text-indigo-600",
    iconBg: "bg-indigo-50",
  },
  {
    id: "maternity",
    name: "Maternity Leave",
    description: "For new mothers",
    icon: Baby,
    color: "text-rose-500",
    iconBg: "bg-pink-50",
  },
  {
    id: "paternity",
    name: "Paternity Leave",
    description: "For new fathers",
    icon: Users,
    color: "text-sky-600",
    iconBg: "bg-sky-50",
  },
  {
    id: "other",
    name: "Other Leave",
    description: "Special cases",
    icon: MoreHorizontal,
    color: "text-slate-600",
    iconBg: "bg-slate-100",
  },
];

interface TeamMember {
  name: string;
  initials: string;
  avatarBg: string;
  avatarColor: string;
  statusText: string;
  statusColor: string;
  statusDot: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: "John Davis",
    initials: "JD",
    avatarBg: "bg-blue-100",
    avatarColor: "text-blue-700",
    statusText: "Available",
    statusColor: "text-emerald-600",
    statusDot: "bg-emerald-500",
  },
  {
    name: "Sara Mohamed",
    initials: "SM",
    avatarBg: "bg-amber-100",
    avatarColor: "text-amber-700",
    statusText: "On Leave (20–22 Jan)",
    statusColor: "text-rose-600",
    statusDot: "bg-rose-500",
  },
  {
    name: "Ahmed Khan",
    initials: "AK",
    avatarBg: "bg-emerald-100",
    avatarColor: "text-emerald-700",
    statusText: "Available",
    statusColor: "text-emerald-600",
    statusDot: "bg-emerald-500",
  },
  {
    name: "Fatima Ali",
    initials: "FL",
    avatarBg: "bg-sky-100",
    avatarColor: "text-sky-700",
    statusText: "Available",
    statusColor: "text-emerald-600",
    statusDot: "bg-emerald-500",
  },
  {
    name: "Youssef Raza",
    initials: "YR",
    avatarBg: "bg-indigo-100",
    avatarColor: "text-indigo-700",
    statusText: "On Business Trip",
    statusColor: "text-amber-600",
    statusDot: "bg-amber-500",
  },
];

interface ApprovalStep {
  role: string;
  name: string;
  status: string;
  badgeClass: string;
  iconBg: string;
  iconColor: string;
}

const APPROVAL_STEPS: ApprovalStep[] = [
  {
    role: "Line Manager",
    name: "John Davis",
    status: "Pending",
    badgeClass: "text-amber-700 bg-amber-50 border border-amber-200/60",
    iconBg: "bg-blue-50 text-blue-600",
    iconColor: "text-blue-600",
  },
  {
    role: "Department Head",
    name: "Sara Wilson",
    status: "Not Started",
    badgeClass: "text-slate-500 bg-slate-50 border border-slate-200",
    iconBg: "bg-slate-100 text-slate-500",
    iconColor: "text-slate-500",
  },
  {
    role: "HR",
    name: "HR Operations",
    status: "Not Started",
    badgeClass: "text-slate-500 bg-slate-50 border border-slate-200",
    iconBg: "bg-slate-100 text-slate-500",
    iconColor: "text-slate-500",
  },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// =====================================================
// MAIN WORKSPACE COMPONENT
// =====================================================

export function LeaveWorkspace() {
  const { setCustomCrumbs } = usePageBarDispatch();

  // Set top breadcrumbs
  React.useEffect(() => {
    setCustomCrumbs([
      {
        label: "Leave & Requests",
        href: "/app/leave",
      },
      {
        label: "Apply for Leave",
        isCurrent: true,
      },
    ]);
    return () => setCustomCrumbs(null);
  }, [setCustomCrumbs]);

  // Stepper state
  const [currentStep, setCurrentStep] = React.useState<number>(1);

  // Leave Type state
  const [selectedTypeId, setSelectedTypeId] =
    React.useState<string>("annual");

  // Dual Month Calendar state: initialize to current date!
  const today = React.useMemo(() => startOfToday(), []);

  const [viewMonth, setViewMonth] = React.useState<Date>(() =>
    startOfMonth(today)
  );
  const [startDate, setStartDate] = React.useState<Date | null>(() => today);
  const [endDate, setEndDate] = React.useState<Date | null>(() => today);

  // Reason state
  const [reason, setReason] = React.useState<string>("");

  // Attachment state
  const [attachment, setAttachment] = React.useState<{
    name: string;
    size: string;
  } | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Modals
  const [policyOpen, setPolicyOpen] = React.useState(false);
  const [allTypesOpen, setAllTypesOpen] = React.useState(false);
  const [teamCalendarOpen, setTeamCalendarOpen] =
    React.useState(false);
  const [approvalDetailsOpen, setApprovalDetailsOpen] =
    React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  // Calculate durations
  const { totalDays, workingDays } = React.useMemo(() => {
    if (!startDate) return { totalDays: 0, workingDays: 0 };
    const end = endDate ?? startDate;
    if (end < startDate) return { totalDays: 0, workingDays: 0 };

    const total = differenceInCalendarDays(end, startDate) + 1;
    const intervalDays = eachDayOfInterval({
      start: startDate,
      end,
    });
    const working = intervalDays.filter((d) => !isWeekend(d)).length;

    return { totalDays: total, workingDays: working };
  }, [startDate, endDate]);

  // Calendar Click Handler
  const handleDateClick = React.useCallback(
    (clicked: Date) => {
      if (!startDate || (startDate && endDate)) {
        setStartDate(clicked);
        setEndDate(null);
      } else if (startDate && !endDate) {
        if (clicked < startDate) {
          setStartDate(clicked);
          setEndDate(null);
        } else {
          setEndDate(clicked);
        }
      }
    },
    [startDate, endDate]
  );

  // File Upload Handlers
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const sizeKb = Math.round(file.size / 1024);
      const sizeStr =
        sizeKb > 1024
          ? `${(sizeKb / 1024).toFixed(1)} MB`
          : `${sizeKb} KB`;
      setAttachment({ name: file.name, size: sizeStr });
      toast.success(`Attached ${file.name}`);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const sizeKb = Math.round(file.size / 1024);
      const sizeStr =
        sizeKb > 1024
          ? `${(sizeKb / 1024).toFixed(1)} MB`
          : `${sizeKb} KB`;
      setAttachment({ name: file.name, size: sizeStr });
      toast.success(`Attached ${file.name}`);
    }
  };

  // Submission
  const handleSaveDraft = () => {
    try {
      localStorage.setItem(
        "oms-leave-draft",
        JSON.stringify({
          selectedTypeId,
          startDate,
          endDate,
          reason,
          attachment,
        })
      );
      toast.success("Leave request saved as draft");
    } catch {
      toast.error("Could not save draft");
    }
  };

  const handleCancel = () => {
    setStartDate(today);
    setEndDate(today);
    setViewMonth(startOfMonth(today));
    setSelectedTypeId("annual");
    setReason("");
    setAttachment(null);
    toast.info("Reset to today's date and defaults");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      toast.error("Please select both start and end dates.");
      return;
    }
    if (!reason.trim()) {
      toast.error("Please provide a reason for the leave.");
      return;
    }
    setConfirmOpen(true);
  };

  const executeSubmit = () => {
    setConfirmOpen(false);
    setCurrentStep(4);
    toast.success("Leave request submitted successfully", {
      description:
        "Ref #LV-2026-0043 has been queued for Line Manager approval.",
    });
  };

  // Months for Dual Picker
  const month1 = viewMonth;
  const month2 = addMonths(viewMonth, 1);

  const selectedTypeObject = LEAVE_TYPES.find(
    (t) => t.id === selectedTypeId
  );

  return (
    <div className="min-h-full w-full bg-[#f8fafc] text-slate-800 dark:bg-background dark:text-foreground">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Leave & Requests",
            href: "/app/leave",
          },
          {
            label: "Apply for Leave",
            isCurrent: true,
          },
        ]}
      />

      <main className="mx-auto w-full max-w-[1560px] space-y-3.5 px-4 py-3.5 sm:px-6">
        {/* ================================================= */}
        {/* COMPACT TOP HEADER & STEPPER */}
        {/* ================================================= */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Apply for Leave
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Submit your leave request and we&apos;ll take care of the rest.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPolicyOpen(true)}
              className="h-8 cursor-pointer rounded-lg border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-card dark:text-slate-200"
            >
              View Leave Policy
            </Button>
          </div>
        </div>

        {/* COMPACT STEPPER */}
        <div className="flex items-center justify-start gap-3 overflow-x-auto rounded-xl border border-slate-200/70 bg-white px-4 py-2 shadow-2xs dark:border-slate-800 dark:bg-card">
          {[
            { step: 1, label: "Leave Details" },
            { step: 2, label: "Review" },
            { step: 3, label: "Approval" },
            { step: 4, label: "Confirmation" },
          ].map((item, idx, arr) => (
            <div
              key={item.step}
              className="flex shrink-0 items-center gap-3 sm:gap-4"
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex size-5.5 items-center justify-center rounded-full text-[11px] font-semibold shadow-2xs transition-all",
                    currentStep === item.step
                      ? "bg-blue-600 text-white ring-2 ring-blue-100 dark:ring-blue-900/40"
                      : currentStep > item.step
                        ? "bg-emerald-600 text-white"
                        : "border border-slate-300 bg-white text-slate-500 dark:border-slate-700 dark:bg-card dark:text-slate-400"
                  )}
                >
                  {currentStep > item.step ? (
                    <Check className="size-3 stroke-[2.5]" />
                  ) : (
                    item.step
                  )}
                </span>
                <span
                  className={cn(
                    "text-xs font-semibold transition-colors",
                    currentStep === item.step
                      ? "text-blue-900 dark:text-blue-300"
                      : "text-slate-500 dark:text-slate-400"
                  )}
                >
                  {item.label}
                </span>
              </div>
              {idx < arr.length - 1 && (
                <span className="h-[1.5px] w-6 bg-slate-200 sm:w-10 dark:bg-slate-700" />
              )}
            </div>
          ))}
        </div>

        {/* ================================================= */}
        {/* MAIN 2-COLUMN GRID (COMPACT NO-SCROLL LAYOUT) */}
        {/* ================================================= */}
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
          {/* =============================================== */}
          {/* LEFT COLUMN: FORM SECTIONS */}
          {/* =============================================== */}
          <div className="space-y-3.5 lg:col-span-8">
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* SECTION 1: SELECT LEAVE TYPE */}
              <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-card">
                <div className="flex items-center justify-between pb-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    1. Select Leave Type
                  </h2>
                  <button
                    type="button"
                    onClick={() => setAllTypesOpen(true)}
                    className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400"
                  >
                    View All Leave Types
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                  {LEAVE_TYPES.map((item) => {
                    const Icon = item.icon;
                    const isSelected = selectedTypeId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedTypeId(item.id)}
                        className={cn(
                          "relative flex flex-col items-center justify-center rounded-xl p-2.5 text-center transition-all cursor-pointer",
                          isSelected
                            ? "border-2 border-blue-600 bg-blue-50/50 shadow-xs ring-1 ring-blue-600/20 dark:bg-blue-950/30"
                            : "border border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/60 dark:border-slate-800 dark:bg-card dark:hover:bg-slate-800/50"
                        )}
                      >
                        {isSelected && (
                          <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-blue-600 text-white shadow-xs">
                            <Check className="size-2.5 stroke-[3]" />
                          </span>
                        )}

                        <div
                          className={cn(
                            "flex size-8 items-center justify-center rounded-full transition-transform",
                            item.iconBg,
                            item.color
                          )}
                        >
                          <Icon className="size-4" />
                        </div>

                        <p className="mt-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                          {item.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* SECTION 2: SELECT DATES & DURATION */}
              <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-card">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    2. Select Dates
                  </h2>
                  <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                    Current date selected by default
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-12">
                  {/* DUAL CALENDARS */}
                  <div className="space-y-2 xl:col-span-8">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {/* MONTH 1 */}
                      <MonthView
                        month={month1}
                        onPrev={() =>
                          setViewMonth((prev) => subMonths(prev, 1))
                        }
                        showPrevNav={true}
                        startDate={startDate}
                        endDate={endDate}
                        onSelect={handleDateClick}
                      />

                      {/* MONTH 2 */}
                      <MonthView
                        month={month2}
                        onNext={() =>
                          setViewMonth((prev) => addMonths(prev, 1))
                        }
                        showNextNav={true}
                        startDate={startDate}
                        endDate={endDate}
                        onSelect={handleDateClick}
                      />
                    </div>

                    {/* CALENDAR LEGEND */}
                    <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-blue-600" />
                        <span>Selected</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="h-1.5 w-3.5 rounded-sm bg-blue-100 dark:bg-blue-900/60" />
                        <span>In Range</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full border border-blue-500" />
                        <span>Today</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                        <span>Non-working day</span>
                      </div>
                    </div>
                  </div>

                  {/* LEAVE DURATION SUMMARY */}
                  <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 xl:col-span-4 dark:border-slate-800 dark:bg-slate-900/40">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        Leave Duration
                      </h3>

                      <div className="mt-3 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                            <Calendar className="size-3 text-slate-400" />
                            Start Date
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {startDate
                              ? format(startDate, "EEE, dd MMM yyyy")
                              : "—"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                            <Calendar className="size-3 text-slate-400" />
                            End Date
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {endDate
                              ? format(endDate, "EEE, dd MMM yyyy")
                              : "—"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                            <Hash className="size-3 text-slate-400" />
                            Total (Calendar)
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {totalDays} {totalDays === 1 ? "day" : "days"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                            <Briefcase className="size-3 text-slate-400" />
                            Working Days
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {workingDays}{" "}
                            {workingDays === 1 ? "day" : "days"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50/80 p-2 text-[10px] text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300">
                      <Info className="size-3 shrink-0 text-blue-500" />
                      <span>
                        No public holidays fall within this period.
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* SECTIONS 3 & 4: SIDE-BY-SIDE IN 2 COLUMNS TO MINIMIZE SCROLL */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {/* SECTION 3: REASON FOR LEAVE */}
                <section className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-card">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                        3. Reason for Leave
                      </h2>
                      <span className="text-[10px] font-medium text-slate-400">
                        {reason.length}/500
                      </span>
                    </div>
                    <Textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={500}
                      rows={2}
                      placeholder="State reason for leave request..."
                      className="min-h-[56px] resize-none rounded-xl border-slate-200 bg-white text-xs font-medium text-slate-800 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                </section>

                {/* SECTION 4: ATTACHMENTS (OPTIONAL) */}
                <section className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-card">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    className="hidden"
                    accept=".pdf,.png,.jpg,.jpeg"
                  />

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                        4. Attachments (Optional)
                      </h2>
                      <span className="text-[10px] text-slate-400">
                        Max 5 MB
                      </span>
                    </div>

                    {attachment ? (
                      <div className="flex h-[56px] items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3 shadow-2xs dark:border-slate-800 dark:bg-card">
                        <div className="flex min-w-0 items-center gap-2">
                          <FileText className="size-4 text-blue-600 dark:text-blue-400" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                              {attachment.name}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {attachment.size}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="cursor-pointer text-[10px] font-semibold text-blue-600 hover:underline"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={() => setAttachment(null)}
                            className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            title="Remove file"
                          >
                            <X className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className="flex h-[56px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-3 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/20 dark:border-slate-800 dark:bg-slate-900/30"
                      >
                        <Upload className="size-4 text-blue-500" />
                        <p className="text-[11px] text-slate-600 dark:text-slate-300">
                          Drop file or{" "}
                          <span className="font-semibold text-blue-600 underline dark:text-blue-400">
                            upload
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* ACTION BAR */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  className="h-9 cursor-pointer rounded-xl border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-card dark:text-slate-200"
                >
                  Cancel
                </Button>

                <div className="flex items-center gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSaveDraft}
                    className="h-9 cursor-pointer rounded-xl border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-card dark:text-slate-200"
                  >
                    Save as Draft
                  </Button>

                  <Button
                    type="submit"
                    className="h-9 cursor-pointer gap-2 rounded-xl bg-blue-600 px-5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
                  >
                    <Send className="size-3.5" />
                    Submit Request
                  </Button>
                </div>
              </div>
            </form>
          </div>

          {/* =============================================== */}
          {/* RIGHT COLUMN: SIDEBAR WIDGETS (COMPACT) */}
          {/* =============================================== */}
          <div className="space-y-3.5 lg:col-span-4">
            {/* WIDGET 1: MY LEAVE BALANCE */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-card">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  My Leave Balance
                </h2>
                <span className="text-[10px] font-medium text-slate-400">
                  As of {format(today, "dd MMM yyyy")}
                </span>
              </div>

              <div className="mt-3 space-y-3">
                {/* Annual Leave */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                      <TreePalm className="size-3.5 text-emerald-600" />
                      Annual Leave
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      18 / 25 days
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: "72%" }}
                    />
                  </div>
                </div>

                {/* Sick Leave */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                      <Stethoscope className="size-3.5 text-blue-600" />
                      Sick Leave
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      7 / 15 days
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-blue-500"
                      style={{ width: "46%" }}
                    />
                  </div>
                </div>

                {/* Personal Leave */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                      <User className="size-3.5 text-purple-600" />
                      Personal Leave
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      2 / 5 days
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-purple-500"
                      style={{ width: "40%" }}
                    />
                  </div>
                </div>

                {/* Maternity & Paternity row */}
                <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs dark:border-slate-800">
                  <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                    <Baby className="size-3.5 text-rose-500" />
                    Maternity:{" "}
                    <strong className="text-slate-800 dark:text-slate-100">
                      120d
                    </strong>
                  </span>
                  <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                    <Users className="size-3.5 text-sky-600" />
                    Paternity:{" "}
                    <strong className="text-slate-800 dark:text-slate-100">
                      10d
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* WIDGET 2: TEAM AVAILABILITY */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-card">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  Team Availability
                </h2>
                <button
                  type="button"
                  onClick={() => setTeamCalendarOpen(true)}
                  className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400"
                >
                  View Team Calendar
                </button>
              </div>

              <div className="mt-2.5 space-y-2">
                {TEAM_MEMBERS.map((member) => (
                  <div
                    key={member.name}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={cn(
                          "flex size-6 items-center justify-center rounded-full text-[9px] font-bold shadow-2xs",
                          member.avatarBg,
                          member.avatarColor
                        )}
                      >
                        {member.initials}
                      </div>
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        {member.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-medium">
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          member.statusDot
                        )}
                      />
                      <span className={member.statusColor}>
                        {member.statusText}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 p-2 text-[10px] leading-relaxed text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300">
                <Info className="mt-0.5 size-3 shrink-0 text-emerald-600" />
                <span>
                  2 team members are on leave during this period. Your
                  manager is available.
                </span>
              </div>
            </div>

            {/* WIDGET 3: APPROVAL ROUTE */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-card">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  Approval Route
                </h2>
                <button
                  type="button"
                  onClick={() => setApprovalDetailsOpen(true)}
                  className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400"
                >
                  View Details
                </button>
              </div>

              <div className="mt-3 space-y-0">
                {APPROVAL_STEPS.map((step, idx, arr) => (
                  <div
                    key={step.role}
                    className="relative flex items-center justify-between pb-3.5 last:pb-0"
                  >
                    {idx < arr.length - 1 && (
                      <span className="absolute left-3 top-5 h-[calc(100%-10px)] w-px bg-slate-200 dark:bg-slate-700" />
                    )}
                    <div className="relative z-10 flex items-center gap-2.5">
                      <div
                        className={cn(
                          "flex size-6 items-center justify-center rounded-full text-xs shadow-2xs",
                          step.iconBg
                        )}
                      >
                        <User className={cn("size-3", step.iconColor)} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {step.role}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {step.name}
                        </p>
                      </div>
                    </div>
                    <div
                      className={cn(
                        "flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        step.badgeClass
                      )}
                    >
                      <Clock className="size-2.5" />
                      <span>{step.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ================================================= */}
      {/* DIALOGS */}
      {/* ================================================= */}

      {/* VIEW LEAVE POLICY DIALOG */}
      <Dialog open={policyOpen} onOpenChange={setPolicyOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Leave Policy Overview</DialogTitle>
            <DialogDescription>
              Key guidelines governing employee time off and approvals.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2.5 py-2 text-xs text-slate-600 dark:text-slate-300">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <span className="font-bold text-slate-800 dark:text-slate-100">
                Annual Leave:
              </span>{" "}
              Accrues monthly up to 25 or 30 days per calendar year. 14 days
              advance notice recommended.
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <span className="font-bold text-slate-800 dark:text-slate-100">
                Sick Leave:
              </span>{" "}
              Medical certificates are required for consecutive leaves
              exceeding 2 working days.
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <span className="font-bold text-slate-800 dark:text-slate-100">
                Working Days:
              </span>{" "}
              Saturdays, Sundays and officially declared UAE public holidays
              are excluded from day deductions.
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <span className="font-bold text-slate-800 dark:text-slate-100">
                Carry-forward:
              </span>{" "}
              Maximum of 5 unused days can be transferred to the subsequent
              fiscal year.
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPolicyOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ALL LEAVE TYPES DIALOG */}
      <Dialog open={allTypesOpen} onOpenChange={setAllTypesOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>All Leave Types</DialogTitle>
            <DialogDescription>
              Browse eligible leave categories and standard allocations.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 py-2">
            {LEAVE_TYPES.map((t) => {
              const Icon = t.icon;
              return (
                <div
                  key={t.id}
                  onClick={() => {
                    setSelectedTypeId(t.id);
                    setAllTypesOpen(false);
                  }}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-2.5 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "flex size-7 items-center justify-center rounded-lg",
                        t.iconBg,
                        t.color
                      )}
                    >
                      <Icon className="size-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {t.name}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {t.description}
                      </p>
                    </div>
                  </div>
                  {selectedTypeId === t.id && (
                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                      Selected
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAllTypesOpen(false)}
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* VIEW TEAM CALENDAR DIALOG */}
      <Dialog
        open={teamCalendarOpen}
        onOpenChange={setTeamCalendarOpen}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Team Schedule</DialogTitle>
            <DialogDescription>
              Coverage and active leaves for your reporting team.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            {TEAM_MEMBERS.map((m) => (
              <div
                key={m.name}
                className="flex items-center justify-between rounded-lg border border-slate-100 p-2 text-xs dark:border-slate-800"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex size-5.5 items-center justify-center rounded-full text-[9px] font-bold",
                      m.avatarBg,
                      m.avatarColor
                    )}
                  >
                    {m.initials}
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {m.name}
                  </span>
                </div>
                <span className={cn("text-[11px] font-semibold", m.statusColor)}>
                  {m.statusText}
                </span>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setTeamCalendarOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* APPROVAL DETAILS DIALOG */}
      <Dialog
        open={approvalDetailsOpen}
        onOpenChange={setApprovalDetailsOpen}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Approval Route Hierarchy</DialogTitle>
            <DialogDescription>
              Sequence of approvals required for {selectedTypeObject?.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2.5 py-2 text-xs">
            <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
              <span className="font-bold text-slate-800 dark:text-slate-100">
                1. Line Manager (John Davis):
              </span>
              <p className="mt-0.5 text-slate-500">
                Verifies team workload and overlap during the requested dates.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
              <span className="font-bold text-slate-800 dark:text-slate-100">
                2. Department Head (Sara Wilson):
              </span>
              <p className="mt-0.5 text-slate-500">
                Reviews policy exceptions or extended leaves exceeding 5 days.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
              <span className="font-bold text-slate-800 dark:text-slate-100">
                3. HR Operations:
              </span>
              <p className="mt-0.5 text-slate-500">
                Finalizes payroll reconciliation and calendar synchronization.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setApprovalDetailsOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CONFIRMATION / REVIEW DIALOG */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Leave Request</DialogTitle>
            <DialogDescription>
              Review your leave details before submitting for approval.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2.5 py-2 text-xs">
            <div className="flex justify-between border-b pb-2">
              <span className="text-slate-500">Leave Type:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {selectedTypeObject?.name}
              </span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-slate-500">Dates:</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {startDate ? format(startDate, "dd MMM yyyy") : ""} –{" "}
                {endDate ? format(endDate, "dd MMM yyyy") : ""}
              </span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-slate-500">Duration:</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {workingDays} Working Days ({totalDays} Calendar Days)
              </span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-slate-500">Reason:</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {reason}
              </span>
            </div>
            {attachment && (
              <div className="flex justify-between border-b pb-2">
                <span className="text-slate-500">Attachment:</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {attachment.name}
                </span>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(false)}
            >
              Back to Edit
            </Button>
            <Button
              type="button"
              onClick={executeSubmit}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              Confirm & Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// =====================================================
// MONTH VIEW CALENDAR PICKER (COMPACT)
// =====================================================

interface MonthViewProps {
  month: Date;
  onPrev?: () => void;
  onNext?: () => void;
  showPrevNav?: boolean;
  showNextNav?: boolean;
  startDate: Date | null;
  endDate: Date | null;
  onSelect: (date: Date) => void;
}

function MonthView({
  month,
  onPrev,
  onNext,
  showPrevNav,
  showNextNav,
  startDate,
  endDate,
  onSelect,
}: MonthViewProps) {
  const monthTitle = format(month, "MMMM yyyy");
  const year = month.getFullYear();
  const monthIdx = month.getMonth();

  const totalDays = getDaysInMonth(month);
  const firstDayOfWeek = getDay(new Date(year, monthIdx, 1));

  const blanks = Array.from({ length: firstDayOfWeek }, (_, i) => i);
  const days = Array.from({ length: totalDays }, (_, i) => i + 1);

  return (
    <div className="rounded-xl border border-slate-100 bg-white p-2.5 shadow-2xs dark:border-slate-800 dark:bg-card">
      {/* HEADER */}
      <div className="flex items-center justify-between pb-2">
        {showPrevNav ? (
          <button
            type="button"
            onClick={onPrev}
            className="flex size-6 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
            aria-label="Previous month"
          >
            <ChevronLeft className="size-3.5" />
          </button>
        ) : (
          <span className="size-6" />
        )}

        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
          {monthTitle}
        </h4>

        {showNextNav ? (
          <button
            type="button"
            onClick={onNext}
            className="flex size-6 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
            aria-label="Next month"
          >
            <ChevronRight className="size-3.5" />
          </button>
        ) : (
          <span className="size-6" />
        )}
      </div>

      {/* WEEKDAY LABELS */}
      <div className="grid grid-cols-7 text-center text-[10px] font-medium text-slate-400">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-0.5">
            {w}
          </div>
        ))}
      </div>

      {/* DAY CELLS */}
      <div className="grid grid-cols-7 gap-y-0.5 text-center text-xs">
        {blanks.map((b) => (
          <div key={`blank-${b}`} className="h-7" />
        ))}

        {days.map((d) => {
          const dateObj = new Date(year, monthIdx, d);
          const isStart = startDate && isSameDay(dateObj, startDate);
          const isEnd = endDate && isSameDay(dateObj, endDate);
          const isInRange =
            startDate &&
            endDate &&
            isAfter(dateObj, startDate) &&
            isBefore(dateObj, endDate);
          const isCurrent = isToday(dateObj);
          const isWknd = isWeekend(dateObj);

          return (
            <div
              key={`day-${d}`}
              onClick={() => onSelect(dateObj)}
              className={cn(
                "relative flex h-7 items-center justify-center cursor-pointer select-none",
                isInRange && "bg-blue-100/80 dark:bg-blue-900/40",
                isStart &&
                  endDate &&
                  !isSameDay(startDate, endDate) &&
                  "rounded-l-full bg-blue-100/80 dark:bg-blue-900/40",
                isEnd &&
                  startDate &&
                  !isSameDay(startDate, endDate) &&
                  "rounded-r-full bg-blue-100/80 dark:bg-blue-900/40"
              )}
            >
              <span
                className={cn(
                  "flex size-6 items-center justify-center text-[11px] transition-colors",
                  (isStart || isEnd) &&
                    "rounded-full bg-blue-600 font-bold text-white shadow-xs",
                  isInRange && "font-semibold text-blue-900 dark:text-blue-100",
                  !isStart &&
                    !isEnd &&
                    !isInRange &&
                    isCurrent &&
                    "rounded-full ring-1 ring-blue-500 font-semibold text-blue-600",
                  !isStart &&
                    !isEnd &&
                    !isInRange &&
                    !isCurrent &&
                    isWknd &&
                    "text-slate-400 hover:rounded-full hover:bg-slate-100 dark:text-slate-500 dark:hover:bg-slate-800",
                  !isStart &&
                    !isEnd &&
                    !isInRange &&
                    !isCurrent &&
                    !isWknd &&
                    "text-slate-700 hover:rounded-full hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                )}
              >
                {d}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
