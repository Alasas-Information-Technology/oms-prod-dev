"use client";

import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter } from "@/components/ui/alert-dialog";
import * as React from "react";
import {
  AlertTriangle,
  Baby,
  Briefcase,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Hash,
  History,
  Info,
  Loader2,
  MoreHorizontal,
  RefreshCw,
  Send,
  Stethoscope,
  TreePalm,
  Undo2,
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";


import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

import {
  PageBarBreadcrumbs,
  usePageBarDispatch,
} from "@/components/ui/layouts/page-bar-context";

import {
  cancelLeaveRequest,
  createLeaveRequest,
  getLeaveFormContext,
  getLeaveRequestById,
  getLeaveTypes,
  previewLeaveRequest,
  resubmitLeaveRequest,
  submitDraftLeaveRequest,
  uploadLeaveDocument,
  withdrawLeaveRequest,
  type ApprovalRouteStep,
  type LeaveAttachmentMeta,
  type LeavePreviewResponse,
  type LeaveRequestItem,
  type LeaveType,
  type TeamAvailabilityResponse,
} from "@/lib/api/leave-management";

import { cn } from "@/lib/utils";
import { LeaveApprovalDetailSheet } from "./LeaveApprovalDetailSheet";

// =====================================================
// DATA & TYPES
// =====================================================

interface LeaveTypeOption {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  iconBg: string;
  leavePlanId?: string;
  enrollmentId?: string;
  entitlementUnit?: "DAYS" | "HOURS";
  allowHalfDay?: boolean;
  hoursEntry?: boolean;
  requiresDocument?: boolean;
  advanceNoticeDays?: number;
  carryforwardLimit?: number | null;
  payrollTreatment?: string;
  displayOrder?: number;
}

const FALLBACK_LEAVE_TYPES: LeaveTypeOption[] = [
  {
    id: "annual",
    code: "ANNUAL",
    name: "Annual Leave",
    description: "Standard paid annual vacation leave",
    icon: TreePalm,
    color: "text-blue-600",
    iconBg: "bg-sky-50",
    displayOrder: 1,
  },
  {
    id: "sick",
    code: "SICK",
    name: "Sick Leave",
    description: "Medical / sick leave",
    icon: Stethoscope,
    color: "text-blue-600",
    iconBg: "bg-blue-50",
    displayOrder: 2,
  },
  {
    id: "casual",
    code: "CASUAL",
    name: "Casual Leave",
    description: "Short-term personal or casual leave",
    icon: User,
    color: "text-indigo-600",
    iconBg: "bg-indigo-50",
    displayOrder: 3,
  },
  {
    id: "maternity",
    code: "MATERNITY",
    name: "Maternity Leave",
    description: "Paid maternity leave",
    icon: Baby,
    color: "text-rose-500",
    iconBg: "bg-pink-50",
    requiresDocument: true,
    displayOrder: 4,
  },
  {
    id: "personal",
    code: "PERSONAL",
    name: "Personal Leave",
    description: "Personal matters",
    icon: User,
    color: "text-indigo-600",
    iconBg: "bg-indigo-50",
    displayOrder: 5,
  },
  {
    id: "paternity",
    code: "PATERNITY",
    name: "Paternity Leave",
    description: "Paid paternity leave",
    icon: Users,
    color: "text-sky-600",
    iconBg: "bg-sky-50",
    displayOrder: 6,
  },
  {
    id: "other",
    code: "OTHER",
    name: "Other Leave",
    description: "Special cases",
    icon: MoreHorizontal,
    color: "text-slate-600",
    iconBg: "bg-slate-100",
    displayOrder: 7,
  },
];

function resolveLeaveTypeStyle(
  code: string,
  name: string
): Pick<LeaveTypeOption, "icon" | "color" | "iconBg"> {
  const key = `${code} ${name}`.toUpperCase();

  if (key.includes("ANNUAL") || key.includes("VACATION")) {
    return {
      icon: TreePalm,
      color: "text-blue-600",
      iconBg: "bg-sky-50",
    };
  }

  if (key.includes("SICK") || key.includes("MEDICAL")) {
    return {
      icon: Stethoscope,
      color: "text-blue-600",
      iconBg: "bg-blue-50",
    };
  }

  if (key.includes("PERSONAL") || key.includes("CASUAL")) {
    return {
      icon: User,
      color: "text-indigo-600",
      iconBg: "bg-indigo-50",
    };
  }

  if (key.includes("MATERNITY")) {
    return {
      icon: Baby,
      color: "text-rose-500",
      iconBg: "bg-pink-50",
    };
  }

  if (key.includes("PATERNITY") || key.includes("PARENTAL")) {
    return {
      icon: Users,
      color: "text-sky-600",
      iconBg: "bg-sky-50",
    };
  }

  return {
    icon: MoreHorizontal,
    color: "text-slate-600",
    iconBg: "bg-slate-100",
  };
}

function mapDbLeaveTypeToOption(type: LeaveType): LeaveTypeOption {
  const style = resolveLeaveTypeStyle(
    type.leaveTypeCode,
    type.leaveTypeName
  );

  return {
    id: type.leaveTypeId,
    code: type.leaveTypeCode,
    name: type.leaveTypeName,
    description:
      type.leaveTypeDescription ||
      type.description ||
      "Configured leave type",
    icon: style.icon,
    color: style.color,
    iconBg: style.iconBg,
    entitlementUnit: type.hoursEntry ? "HOURS" : "DAYS",
    hoursEntry: type.hoursEntry,
    requiresDocument: type.requiresDocument,
    displayOrder: type.displayOrder ?? 0,
  };
}

const AVATAR_STYLES = [
  { bg: "bg-blue-100", color: "text-blue-700" },
  { bg: "bg-amber-100", color: "text-amber-700" },
  { bg: "bg-emerald-100", color: "text-emerald-700" },
  { bg: "bg-sky-100", color: "text-sky-700" },
  { bg: "bg-indigo-100", color: "text-indigo-700" },
];

const WEEKDAYS = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
];

// =====================================================
// MAIN WORKSPACE COMPONENT
// =====================================================

export function LeaveWorkspace() {
  const { setCustomCrumbs } = usePageBarDispatch();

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

  const [currentStep, setCurrentStep] =
    React.useState<number>(1);

  const [employeeId, setEmployeeId] =
    React.useState<string>("");

  const [leaveTypes, setLeaveTypes] =
    React.useState<LeaveTypeOption[]>([]);

  const [holidays, setHolidays] = React.useState<
    Array<{
      holidayDate: string;
      holidayName: string;
    }>
  >([]);

  const [teamAvailability, setTeamAvailability] =
    React.useState<TeamAvailabilityResponse | null>(null);

  const [approvalRoute, setApprovalRoute] =
    React.useState<ApprovalRouteStep[]>([]);

  const [myRequests, setMyRequests] =
    React.useState<LeaveRequestItem[]>([]);

  const [loadingTypes, setLoadingTypes] =
    React.useState<boolean>(true);

  const [selectedTypeId, setSelectedTypeId] =
    React.useState<string>("");

  const [editingRequest, setEditingRequest] =
    React.useState<LeaveRequestItem | null>(null);

  const [isHalfDay, setIsHalfDay] =
    React.useState<boolean>(false);

  const [halfDayType, setHalfDayType] =
    React.useState<"FIRST_HALF" | "SECOND_HALF">(
      "FIRST_HALF"
    );

  const [startTime, setStartTime] =
    React.useState<string>("09:00");

  const [endTime, setEndTime] =
    React.useState<string>("13:00");

  const [previewData, setPreviewData] =
    React.useState<LeavePreviewResponse | null>(null);

  const [previewLoading, setPreviewLoading] =
    React.useState<boolean>(false);

  const typesGridRef =
    React.useRef<HTMLDivElement | null>(null);

  const [maxSlots, setMaxSlots] =
    React.useState<number>(6);

  React.useEffect(() => {
    const el = typesGridRef.current;

    if (!el) return;

    const updateSlots = () => {
      const width = el.clientWidth;

      if (!width) return;

      if (width < 420) {
        setMaxSlots(2);
      } else if (width < 640) {
        setMaxSlots(3);
      } else if (width < 820) {
        setMaxSlots(4);
      } else if (width < 980) {
        setMaxSlots(5);
      } else {
        setMaxSlots(6);
      }
    };

    updateSlots();

    const observer =
      new ResizeObserver(updateSlots);

    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  const today = React.useMemo(
    () => startOfToday(),
    []
  );

  const [viewMonth, setViewMonth] =
    React.useState<Date>(() => startOfMonth(today));

  const [startDate, setStartDate] =
    React.useState<Date | null>(() => today);

  const [endDate, setEndDate] =
    React.useState<Date | null>(() => today);

  const [reason, setReason] =
    React.useState<string>("");

  const [attachment, setAttachment] =
    React.useState<LeaveAttachmentMeta | null>(null);

  const [uploadingFile, setUploadingFile] =
    React.useState<boolean>(false);

  const [submitting, setSubmitting] =
    React.useState<boolean>(false);

  const fileInputRef =
    React.useRef<HTMLInputElement | null>(null);

  const [policyOpen, setPolicyOpen] =
    React.useState(false);

  const [allTypesOpen, setAllTypesOpen] =
    React.useState(false);

  const [teamCalendarOpen, setTeamCalendarOpen] =
    React.useState(false);

  const [approvalDetailsOpen, setApprovalDetailsOpen] =
    React.useState(false);

  const [confirmOpen, setConfirmOpen] =
    React.useState(false);

  const [historyOpen, setHistoryOpen] =
    React.useState(false);

  const [lastSubmitted, setLastSubmitted] =
    React.useState<LeaveRequestItem | null>(null);

  const [
    inspectedApprovedLeave,
    setInspectedApprovedLeave,
  ] = React.useState<LeaveRequestItem | null>(null);

  const [
    inspectedDetailLoading,
    setInspectedDetailLoading,
  ] = React.useState(false);

  // =====================================================
  // LOAD FORM CONTEXT
  // =====================================================

  const loadFormContext = React.useCallback(async () => {
    setLoadingTypes(true);

    try {
      const ctx = await getLeaveFormContext();

      setEmployeeId(ctx.employee?.employeeId || "");
      setHolidays(ctx.holidays || []);
      setTeamAvailability(ctx.teamAvailability || null);

      if (ctx.defaultRoute?.length) {
        setApprovalRoute(ctx.defaultRoute);
      }

      setMyRequests(ctx.requests || []);

      const mappedTypes: LeaveTypeOption[] = (
        ctx.leaveTypes || []
      ).map((t) => {
        const style = resolveLeaveTypeStyle(
          t.leaveTypeCode,
          t.leaveTypeName
        );

        return {
          id: t.leaveTypeId,
          code: t.leaveTypeCode,
          name: t.leaveTypeName,
          description:
            t.leaveTypeDescription ||
            "Standard configured leave type",
          icon: style.icon,
          color: style.color,
          iconBg: style.iconBg,
          leavePlanId: t.leavePlanId,
          enrollmentId: t.enrollmentId,
          entitlementUnit: t.entitlementUnit,
          allowHalfDay: t.allowHalfDay,
          hoursEntry: t.hoursEntry,
          requiresDocument: t.requiresDocument,
          advanceNoticeDays: t.advanceNoticeDays,
          carryforwardLimit: t.carryforwardLimit,
          payrollTreatment: t.payrollTreatment,
          displayOrder: t.displayOrder,
        };
      });

      if (mappedTypes.length > 0) {
        setLeaveTypes(mappedTypes);

        setSelectedTypeId((prev) =>
          mappedTypes.some((t) => t.id === prev)
            ? prev
            : mappedTypes[0].id
        );
      } else {
        const dbTypes = await getLeaveTypes({
          isActive: true,
        });

        const activeTypes = dbTypes
          .filter((t) => t.isActive && !t.isDeleted)
          .map(mapDbLeaveTypeToOption);

        const resolved =
          activeTypes.length > 0
            ? activeTypes
            : FALLBACK_LEAVE_TYPES;

        setLeaveTypes(resolved);

        setSelectedTypeId((prev) =>
          resolved.some((t) => t.id === prev)
            ? prev
            : resolved[0].id
        );
      }
    } catch {
      try {
        const dbTypes = await getLeaveTypes({
          isActive: true,
        });

        const activeTypes = dbTypes
          .filter((t) => t.isActive && !t.isDeleted)
          .map(mapDbLeaveTypeToOption);

        const resolved =
          activeTypes.length > 0
            ? activeTypes
            : FALLBACK_LEAVE_TYPES;

        setLeaveTypes(resolved);

        setSelectedTypeId((prev) =>
          resolved.some((t) => t.id === prev)
            ? prev
            : resolved[0].id
        );
      } catch {
        setLeaveTypes(FALLBACK_LEAVE_TYPES);

        setSelectedTypeId(
          FALLBACK_LEAVE_TYPES[0].id
        );
      }
    } finally {
      setLoadingTypes(false);
    }
  }, []);

  React.useEffect(() => {
    void loadFormContext();
  }, [loadFormContext]);

  const selectedTypeObject = React.useMemo(
    () =>
      leaveTypes.find(
        (t) => t.id === selectedTypeId
      ),
    [leaveTypes, selectedTypeId]
  );

  // =====================================================
  // LIVE LEAVE PREVIEW
  // =====================================================

  React.useEffect(() => {
    if (!selectedTypeId || !startDate) return;

    const effectiveEnd = endDate ?? startDate;

    if (effectiveEnd < startDate) return;

    const sStr = format(startDate, "yyyy-MM-dd");
    const eStr = format(effectiveEnd, "yyyy-MM-dd");

    let cancelled = false;

    setPreviewLoading(true);

    previewLeaveRequest({
      leaveRequestId: editingRequest?.leaveRequestId,
      employeeId: employeeId || undefined,
      leaveTypeId: selectedTypeId,
      leavePlanId: selectedTypeObject?.leavePlanId,
      enrollmentId: selectedTypeObject?.enrollmentId,
      startDate: sStr,
      endDate: eStr,
      isHalfDay,
      halfDayType: isHalfDay
        ? halfDayType
        : undefined,
      startTime:
        selectedTypeObject?.hoursEntry ||
        selectedTypeObject?.entitlementUnit === "HOURS"
          ? `${startTime}:00`
          : null,
      endTime:
        selectedTypeObject?.hoursEntry ||
        selectedTypeObject?.entitlementUnit === "HOURS"
          ? `${endTime}:00`
          : null,
      hasAttachment: Boolean(attachment),
    })
      .then((res) => {
        if (cancelled) return;

        setPreviewData(res);

        if (res.route?.length) {
          setApprovalRoute(res.route);
        }

        if (res.teamAvailability) {
          setTeamAvailability(
            res.teamAvailability
          );
        }
      })
      .catch(() => {
        // Fallback to local calculation if offline.
      })
      .finally(() => {
        if (!cancelled) {
          setPreviewLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    selectedTypeId,
    selectedTypeObject,
    startDate,
    endDate,
    isHalfDay,
    halfDayType,
    startTime,
    endTime,
    attachment,
    employeeId,
    editingRequest?.leaveRequestId,
  ]);

  // =====================================================
  // LEAVE DURATION
  // =====================================================

  const { totalDays, workingDays } =
    React.useMemo(() => {
      if (previewData?.duration) {
        return {
          totalDays:
            previewData.duration.calendarDays,
          workingDays:
            previewData.duration.requestedDays,
        };
      }

      if (!startDate) {
        return {
          totalDays: 0,
          workingDays: 0,
        };
      }

      const end = endDate ?? startDate;

      if (end < startDate) {
        return {
          totalDays: 0,
          workingDays: 0,
        };
      }

      const total =
        differenceInCalendarDays(
          end,
          startDate
        ) + 1;

      const holidaySet = new Set(
        holidays.map((h) => h.holidayDate)
      );

      const intervalDays = eachDayOfInterval({
        start: startDate,
        end,
      });

      const working = intervalDays.filter(
        (d) =>
          !isWeekend(d) &&
          !holidaySet.has(
            format(d, "yyyy-MM-dd")
          )
      ).length;

      return {
        totalDays: total,
        workingDays:
          isHalfDay && working === 1
            ? 0.5
            : working,
      };
    }, [
      startDate,
      endDate,
      previewData,
      holidays,
      isHalfDay,
    ]);

  // =====================================================
  // APPROVED LEAVE DATES
  // =====================================================

  const approvedLeaveMap = React.useMemo(() => {
    const map =
      new Map<string, LeaveRequestItem>();

    for (const req of myRequests) {
      const status = (
        req.requestStatus || ""
      )
        .trim()
        .toUpperCase();

      const effective = (
        req.effectiveStatusLabel || ""
      )
        .trim()
        .toUpperCase();

      const isApproved =
        status === "APPROVED" ||
        status === "COMPLETED" ||
        effective === "APPROVED";

      if (!isApproved) continue;

      if (
        editingRequest &&
        req.leaveRequestId ===
          editingRequest.leaveRequestId
      ) {
        continue;
      }

      if (!req.startDate || !req.endDate) {
        continue;
      }

      const start = new Date(
        `${req.startDate.trim().slice(0, 10)}T00:00:00`
      );

      const end = new Date(
        `${req.endDate.trim().slice(0, 10)}T00:00:00`
      );

      if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime())
      ) {
        continue;
      }

      const [rangeStart, rangeEnd] =
        start <= end
          ? [start, end]
          : [end, start];

      for (const day of eachDayOfInterval({
        start: rangeStart,
        end: rangeEnd,
      })) {
        map.set(
          format(day, "yyyy-MM-dd"),
          req
        );
      }
    }

    return map;
  }, [myRequests, editingRequest]);

  React.useEffect(() => {
    if (
      !startDate ||
      approvedLeaveMap.size === 0
    ) {
      return;
    }

    const startIso = format(
      startDate,
      "yyyy-MM-dd"
    );

    if (approvedLeaveMap.has(startIso)) {
      setStartDate(null);
      setEndDate(null);
    }
  }, [approvedLeaveMap, startDate]);

  const openApprovedLeaveDrawer =
    React.useCallback(
      async (req: LeaveRequestItem) => {
        setInspectedApprovedLeave(req);
        setInspectedDetailLoading(true);

        try {
          const full =
            await getLeaveRequestById(
              req.leaveRequestId
            );

          setInspectedApprovedLeave(full);
        } catch {
          // Keep summary if detail fetch fails.
        } finally {
          setInspectedDetailLoading(false);
        }
      },
      []
    );

  // =====================================================
  // CALENDAR SELECTION
  // =====================================================

  const handleDateClick = React.useCallback(
    (clicked: Date) => {
      const clickedIso = format(
        clicked,
        "yyyy-MM-dd"
      );

      const existingApproved =
        approvedLeaveMap.get(clickedIso);

      if (existingApproved) {
        void openApprovedLeaveDrawer(
          existingApproved
        );

        return;
      }

      if (!startDate || (startDate && endDate)) {
        setStartDate(clicked);
        setEndDate(null);
      } else if (startDate && !endDate) {
        if (clicked < startDate) {
          setStartDate(clicked);
          setEndDate(null);
        } else {
          const hasApprovedInRange =
            eachDayOfInterval({
              start: startDate,
              end: clicked,
            }).some((day) =>
              approvedLeaveMap.has(
                format(day, "yyyy-MM-dd")
              )
            );

          if (hasApprovedInRange) {
            toast.error(
              "Selected date range overlaps with an already approved leave. Please choose dates outside approved leave periods."
            );

            return;
          }

          setEndDate(clicked);

          if (!isSameDay(clicked, startDate)) {
            setIsHalfDay(false);
          }
        }
      }
    },
    [
      startDate,
      endDate,
      approvedLeaveMap,
      openApprovedLeaveDrawer,
    ]
  );

  // =====================================================
  // ATTACHMENTS
  // =====================================================

  const processFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error(
        "File size exceeds 5 MB limit."
      );

      return;
    }

    setUploadingFile(true);

    try {
      const uploaded =
        await uploadLeaveDocument(
          file,
          employeeId || undefined
        );

      setAttachment(uploaded);

      toast.success(
        `Attached ${uploaded.originalName}`
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to upload document."
      );
    } finally {
      setUploadingFile(false);
    }
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (
    e: React.DragEvent<HTMLDivElement>
  ) => {
    e.preventDefault();

    const file = e.dataTransfer.files?.[0];

    if (file) {
      void processFile(file);
    }
  };

  // =====================================================
  // SAVE DRAFT
  // =====================================================

  const handleSaveDraft = async () => {
    if (!startDate) {
      toast.error(
        "Please select a start date."
      );

      return;
    }

    const effectiveEnd = endDate ?? startDate;

    setSubmitting(true);

    try {
      const saved = await createLeaveRequest({
        employeeId: employeeId || undefined,
        leaveTypeId: selectedTypeId,
        leavePlanId: selectedTypeObject?.leavePlanId,
        enrollmentId: selectedTypeObject?.enrollmentId,
        startDate: format(
          startDate,
          "yyyy-MM-dd"
        ),
        endDate: format(
          effectiveEnd,
          "yyyy-MM-dd"
        ),
        isHalfDay,
        halfDayType: isHalfDay
          ? halfDayType
          : undefined,
        startTime:
          selectedTypeObject?.hoursEntry ||
          selectedTypeObject?.entitlementUnit ===
            "HOURS"
            ? `${startTime}:00`
            : null,
        endTime:
          selectedTypeObject?.hoursEntry ||
          selectedTypeObject?.entitlementUnit ===
            "HOURS"
            ? `${endTime}:00`
            : null,
        reason: reason.trim() || null,
        attachment,
        submit: false,
      });

      toast.success(
        `Draft saved (${saved.requestNumber})`
      );

      await loadFormContext();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not save draft"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // =====================================================
  // CANCEL / RESET FORM
  // =====================================================

  const handleCancel = () => {
    setStartDate(today);
    setEndDate(today);
    setViewMonth(startOfMonth(today));
    setSelectedTypeId(leaveTypes[0]?.id ?? "");
    setReason("");
    setAttachment(null);
    setIsHalfDay(false);
    setEditingRequest(null);
    setCurrentStep(1);

    toast.info(
      "Reset to today's date and defaults"
    );
  };

  // =====================================================
  // SUBMISSION VALIDATION
  // =====================================================

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const effectiveEnd = endDate ?? startDate;

    if (!startDate || !effectiveEnd) {
      toast.error(
        "Please select your leave start and end dates."
      );

      return;
    }

    if (!endDate) {
      setEndDate(startDate);
    }

    if (workingDays <= 0) {
      toast.error(
        "The selected date range has 0 working days (weekends/public holidays are excluded)."
      );

      return;
    }

    if (!reason.trim()) {
      toast.error(
        "Please provide a reason for your leave request."
      );

      return;
    }

    if (
      selectedTypeObject?.requiresDocument &&
      !attachment
    ) {
      toast.error(
        `Supporting document is required before submitting ${selectedTypeObject.name}.`
      );

      return;
    }

    if (
      previewData?.conflicts &&
      previewData.conflicts.length > 0
    ) {
      toast.error(
        previewData.conflicts[0].message
      );

      return;
    }

    if (
      previewData?.balanceImpact?.exceedsBalance &&
      !previewData.balanceImpact.allowNegativeBalance
    ) {
      toast.error(
        "Insufficient leave balance for this request."
      );

      return;
    }

    setCurrentStep(2);
    setConfirmOpen(true);
  };

  // =====================================================
  // SUBMIT LEAVE REQUEST
  // =====================================================

  const executeSubmit = async () => {
    if (!startDate) return;

    const effectiveEnd = endDate ?? startDate;

    setSubmitting(true);

    try {
      let submitted: LeaveRequestItem;

      if (
        editingRequest &&
        ["SENT_BACK", "RETURNED"].includes(
          editingRequest.requestStatus.toUpperCase()
        )
      ) {
        submitted = await resubmitLeaveRequest(
          editingRequest.leaveRequestId,
          {
            startDate: format(
              startDate,
              "yyyy-MM-dd"
            ),
            endDate: format(
              effectiveEnd,
              "yyyy-MM-dd"
            ),
            isHalfDay,
            startTime:
              selectedTypeObject?.hoursEntry ||
              selectedTypeObject?.entitlementUnit ===
                "HOURS"
                ? `${startTime}:00`
                : null,
            endTime:
              selectedTypeObject?.hoursEntry ||
              selectedTypeObject?.entitlementUnit ===
                "HOURS"
                ? `${endTime}:00`
                : null,
            reason: reason.trim(),
            attachment,
          }
        );
      } else {
        submitted = await createLeaveRequest(
          {
            employeeId: employeeId || undefined,
            leaveTypeId: selectedTypeId,
            leavePlanId:
              selectedTypeObject?.leavePlanId,
            enrollmentId:
              selectedTypeObject?.enrollmentId,
            startDate: format(
              startDate,
              "yyyy-MM-dd"
            ),
            endDate: format(
              effectiveEnd,
              "yyyy-MM-dd"
            ),
            isHalfDay,
            halfDayType: isHalfDay
              ? halfDayType
              : undefined,
            startTime:
              selectedTypeObject?.hoursEntry ||
              selectedTypeObject?.entitlementUnit ===
                "HOURS"
                ? `${startTime}:00`
                : null,
            endTime:
              selectedTypeObject?.hoursEntry ||
              selectedTypeObject?.entitlementUnit ===
                "HOURS"
                ? `${endTime}:00`
                : null,
            reason: reason.trim(),
            attachment,
            submit: true,
          },
          `lv-submit-${Date.now()}`
        );
      }

      setConfirmOpen(false);
      setLastSubmitted(submitted);
      setEditingRequest(null);
      setCurrentStep(4);

      toast.success(
        "Leave request submitted successfully",
        {
          description: `Ref #${submitted.requestNumber} has been routed for approval.`,
        }
      );

      await loadFormContext();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to submit leave request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // =====================================================
  // LEAVE REVISION
  // =====================================================

  const handleLoadRequestForRevision = (
    req: LeaveRequestItem
  ) => {
    setEditingRequest(req);

    if (req.leaveTypeId) {
      setSelectedTypeId(req.leaveTypeId);
    }

    const s = new Date(
      req.startDate + "T00:00:00"
    );

    const e = new Date(
      req.endDate + "T00:00:00"
    );

    if (!Number.isNaN(s.getTime())) {
      setStartDate(s);
      setViewMonth(startOfMonth(s));
    }

    if (!Number.isNaN(e.getTime())) {
      setEndDate(e);
    }

    setIsHalfDay(req.requestedUnits === 0.5);
    setReason(req.reason || "");
    setAttachment(req.attachment || null);
    setCurrentStep(1);
    setHistoryOpen(false);

    toast.info(
      `Loaded ${req.requestNumber} for revision. Existing attachments are retained.`
    );
  };

  const handleWithdrawRequest = async (
    req: LeaveRequestItem
  ) => {
    try {
      const res = await withdrawLeaveRequest(
        req.leaveRequestId
      );

      toast.success(res.message);

      await loadFormContext();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to withdraw request."
      );
    }
  };

  const handleCancelApprovedRequest = async (
    req: LeaveRequestItem
  ) => {
    try {
      const res = await cancelLeaveRequest(
        req.leaveRequestId
      );

      toast.success(res.message);

      await loadFormContext();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to cancel request."
      );
    }
  };

  const handleSubmitExistingDraft = async (
    req: LeaveRequestItem
  ) => {
    try {
      const submitted =
        await submitDraftLeaveRequest(
          req.leaveRequestId
        );

      toast.success(
        `Draft ${submitted.requestNumber} submitted for approval.`
      );

      await loadFormContext();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to submit draft."
      );
    }
  };

  // =====================================================
  // CALENDAR VALUES
  // =====================================================

  const month1 = viewMonth;
  const month2 = addMonths(viewMonth, 1);

  const isSingleDay =
    startDate !== null &&
    (
      endDate === null ||
      isSameDay(startDate, endDate)
    );

  const holidaysInPeriod =
    previewData?.duration?.holidaysInPeriod ?? [];

  const holidayDateSet = React.useMemo(
    () =>
      new Set(
        holidays.map((h) => h.holidayDate)
      ),
    [holidays]
  );

  // =====================================================
  // PAGE
  // =====================================================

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

      <main className="w-full space-y-3.5 px-4 py-3.5 sm:px-6">

        {/* TOP HEADER */}

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">

            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Apply for Leave
            </h1>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Submit your leave request and we&apos;ll
              take care of the rest.
            </p>

          </div>

          <div className="flex items-center gap-2.5">

            <Button
              type="button"
              variant="outline"
              onClick={() => setHistoryOpen(true)}
              className="h-8 cursor-pointer gap-1.5 rounded-lg border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-card dark:text-slate-200"
            >
              <History className="size-3.5" />

              My Requests ({myRequests.length})
            </Button>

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

        {/* REVISION BANNER */}

        {editingRequest && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">

            <div className="flex items-center gap-2">

              <AlertTriangle className="size-4 shrink-0 text-amber-600" />

              <div>

                <span className="font-bold">
                  Revising {editingRequest.requestNumber} (
                  {editingRequest.effectiveStatusLabel ||
                    editingRequest.requestStatus}
                  ):
                </span>{" "}

                {editingRequest.returnFeedback?.comment
                  ? `"${editingRequest.returnFeedback.comment}" (Linked to: ${editingRequest.returnFeedback.linkedField || "GENERAL"})`
                  : "Update dates, reason, or attachment and resubmit. Existing attachments are retained."}

              </div>

            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancel}
              className="h-7 text-xs"
            >
              Exit Revision
            </Button>

          </div>
        )}

        {/* CONFIRMATION BANNER */}

        {currentStep === 4 && lastSubmitted && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">

            <div className="flex items-center gap-2">

              <Check className="size-4 shrink-0 text-emerald-600" />

              <div>

                <span className="font-bold">
                  Submitted Reference #
                  {lastSubmitted.requestNumber}:
                </span>{" "}

                Status is{" "}

                <strong>
                  {lastSubmitted.effectiveStatusLabel ||
                    "Pending Approval"}
                </strong>.

              </div>

            </div>

            <div className="flex items-center gap-2">

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setHistoryOpen(true)}
                className="h-7 text-xs"
              >
                Track Request
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setCurrentStep(1);
                  setLastSubmitted(null);
                }}
                className="h-7 text-xs"
              >
                New Request
              </Button>

            </div>

          </div>
        )}

        {/* STEPPER */}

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

        {/* MAIN TWO COLUMN GRID */}

        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">

          {/* LEFT COLUMN */}

          <div className="space-y-3.5 lg:col-span-8">

            <form
              onSubmit={handleSubmit}
              className="space-y-3.5"
            >

              {/* SECTION 1: SELECT LEAVE TYPE */}

              <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-card">

                <div className="flex items-center justify-between pb-2">

                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    1. Select Leave Type
                  </h2>

                  {selectedTypeObject && (
                    <button
                      type="button"
                      onClick={() => setPolicyOpen(true)}
                      className="cursor-pointer text-[11px] font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {selectedTypeObject.name} Policy{" "}

                      {selectedTypeObject.requiresDocument
                        ? "· Evidence Required"
                        : "· Standard"}
                    </button>
                  )}

                </div>

                <div
                  ref={typesGridRef}
                  className="grid gap-2"
                  style={{
                    gridTemplateColumns:
                      `repeat(${maxSlots}, minmax(0, 1fr))`,
                  }}
                >

                  {loadingTypes
                    ? Array.from({
                        length: maxSlots,
                      }).map((_, idx) => (
                        <div
                          key={`skeleton-${idx}`}
                          className="flex flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-white p-2.5 text-center dark:border-slate-800 dark:bg-card"
                        >
                          <Skeleton className="size-8 rounded-full" />

                          <Skeleton className="mt-2 h-3.5 w-20 rounded-md" />

                          <Skeleton className="mt-1.5 h-2.5 w-24 rounded-md" />

                        </div>
                      ))
                    : (() => {
                        const hasOverflow =
                          leaveTypes.length > maxSlots;

                        const visibleCount =
                          hasOverflow
                            ? Math.max(1, maxSlots - 1)
                            : leaveTypes.length;

                        const visibleTypes =
                          leaveTypes.slice(
                            0,
                            visibleCount
                          );

                        const overflowTypes =
                          hasOverflow
                            ? leaveTypes.slice(
                                visibleCount
                              )
                            : [];

                        const selectedOverflowType =
                          overflowTypes.find(
                            (t) =>
                              t.id === selectedTypeId
                          );

                        return (
                          <>

                            {visibleTypes.map((item) => {
                              const Icon = item.icon;

                              const isSelected =
                                selectedTypeId === item.id;

                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() =>
                                    setSelectedTypeId(
                                      item.id
                                    )
                                  }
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

                                  <p className="mt-1.5 w-full truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                                    {item.name}
                                  </p>

                                  <p className="mt-0.5 line-clamp-1 w-full text-[10px] text-slate-500 dark:text-slate-400">
                                    {item.description}
                                  </p>

                                </button>
                              );
                            })}

                            {hasOverflow && (
                              <button
                                type="button"
                                onClick={() =>
                                  setAllTypesOpen(true)
                                }
                                className={cn(
                                  "relative flex flex-col items-center justify-center rounded-xl p-2.5 text-center transition-all cursor-pointer",
                                  selectedOverflowType
                                    ? "border-2 border-blue-600 bg-blue-50/50 shadow-xs ring-1 ring-blue-600/20 dark:bg-blue-950/30"
                                    : "border border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/60 dark:border-slate-800 dark:bg-card dark:hover:bg-slate-800/50"
                                )}
                              >

                                {selectedOverflowType && (
                                  <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-blue-600 text-white shadow-xs">

                                    <Check className="size-2.5 stroke-[3]" />

                                  </span>
                                )}

                                <div
                                  className={cn(
                                    "flex size-8 items-center justify-center rounded-full transition-transform",
                                    selectedOverflowType
                                      ? cn(
                                          selectedOverflowType.iconBg,
                                          selectedOverflowType.color
                                        )
                                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                  )}
                                >
                                  <MoreHorizontal className="size-4" />
                                </div>

                                <p className="mt-1.5 w-full truncate text-xs font-semibold text-slate-900 dark:text-slate-100">

                                  {selectedOverflowType
                                    ? selectedOverflowType.name
                                    : "More"}

                                </p>

                                <p className="mt-0.5 line-clamp-1 w-full text-[10px] text-slate-500 dark:text-slate-400">

                                  {selectedOverflowType
                                    ? `+${overflowTypes.length} more options`
                                    : `+${overflowTypes.length} more ${
                                        overflowTypes.length === 1
                                          ? "type"
                                          : "types"
                                      }`}

                                </p>

                              </button>
                            )}

                          </>
                        );
                      })()}

                </div>

              </section>

              {/* SECTION 2: SELECT DATES */}

              <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-card">

                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">

                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    2. Select Dates
                  </h2>

                  <div className="flex items-center gap-3">

                    {selectedTypeObject?.allowHalfDay !==
                      false &&
                      isSingleDay && (
                        <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">

                          <input
                            type="checkbox"
                            checked={isHalfDay}
                            onChange={(e) =>
                              setIsHalfDay(e.target.checked)
                            }
                            className="size-3.5 rounded border-slate-300 text-blue-600"
                          />

                          Half Day (0.5d)

                        </label>
                      )}

                    {isHalfDay && isSingleDay && (
                      <select
                        value={halfDayType}
                        onChange={(e) =>
                          setHalfDayType(
                            e.target.value as
                              | "FIRST_HALF"
                              | "SECOND_HALF"
                          )
                        }
                        className="h-6 rounded border border-slate-200 bg-slate-50 px-1.5 text-[11px] font-medium text-slate-700"
                      >

                        <option value="FIRST_HALF">
                          Morning
                        </option>

                        <option value="SECOND_HALF">
                          Afternoon
                        </option>

                      </select>
                    )}

                    {(selectedTypeObject?.hoursEntry ||
                      selectedTypeObject?.entitlementUnit ===
                        "HOURS") &&
                      isSingleDay && (
                        <div className="flex items-center gap-1.5 text-[11px]">

                          <input
                            type="time"
                            value={startTime}
                            onChange={(e) =>
                              setStartTime(e.target.value)
                            }
                            className="h-6 rounded border border-slate-200 px-1 text-[11px]"
                          />

                          <span>to</span>

                          <input
                            type="time"
                            value={endTime}
                            onChange={(e) =>
                              setEndTime(e.target.value)
                            }
                            className="h-6 rounded border border-slate-200 px-1 text-[11px]"
                          />

                        </div>
                      )}

                    <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                      Current date selected by default
                    </span>

                  </div>

                </div>

                <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-12">

                  {/* DUAL CALENDARS */}

                  <div className="space-y-2 xl:col-span-8">

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                      <MonthView
                        month={month1}
                        onPrev={() =>
                          setViewMonth((prev) =>
                            subMonths(prev, 1)
                          )
                        }
                        showPrevNav={true}
                        startDate={startDate}
                        endDate={endDate}
                        holidayDates={holidayDateSet}
                        approvedLeaveMap={approvedLeaveMap}
                        onSelect={handleDateClick}
                      />

                      <MonthView
                        month={month2}
                        onNext={() =>
                          setViewMonth((prev) =>
                            addMonths(prev, 1)
                          )
                        }
                        showNextNav={true}
                        startDate={startDate}
                        endDate={endDate}
                        holidayDates={holidayDateSet}
                        approvedLeaveMap={approvedLeaveMap}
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

                      <div className="flex items-center gap-1.5">

                        <span className="size-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200 dark:ring-emerald-900" />

                        <span>Approved Leave</span>

                      </div>

                    </div>

                  </div>

                  {/* LEAVE DURATION */}

                  <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 xl:col-span-4 dark:border-slate-800 dark:bg-slate-900/40">

                    <div>

                      <div className="flex items-center justify-between">

                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                          Leave Duration
                        </h3>

                        {previewLoading && (
                          <Loader2 className="size-3 animate-spin text-blue-600" />
                        )}

                      </div>

                      <div className="mt-3 space-y-2.5">

                        <div className="flex items-center justify-between text-xs">

                          <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">

                            <Calendar className="size-3 text-slate-400" />

                            Start Date

                          </span>

                          <span className="font-semibold text-slate-800 dark:text-slate-100">

                            {startDate
                              ? format(
                                  startDate,
                                  "EEE, dd MMM yyyy"
                                )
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
                              ? format(
                                  endDate,
                                  "EEE, dd MMM yyyy"
                                )
                              : startDate
                                ? format(
                                    startDate,
                                    "EEE, dd MMM yyyy"
                                  )
                                : "—"}

                          </span>

                        </div>

                        <div className="flex items-center justify-between text-xs">

                          <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">

                            <Hash className="size-3 text-slate-400" />

                            Total (Calendar)

                          </span>

                          <span className="font-semibold text-slate-800 dark:text-slate-100">

                            {totalDays}{" "}
                            {totalDays === 1
                              ? "day"
                              : "days"}

                          </span>

                        </div>

                        <div className="flex items-center justify-between text-xs">

                          <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">

                            <Briefcase className="size-3 text-slate-400" />

                            Working Days

                          </span>

                          <span className="font-semibold text-slate-800 dark:text-slate-100">

                            {workingDays}{" "}
                            {workingDays === 1
                              ? "day"
                              : "days"}

                          </span>

                        </div>

                      </div>

                    </div>

                    <div className="mt-3 space-y-1.5">

                      {previewData?.conflicts &&
                      previewData.conflicts.length > 0 ? (
                        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50/90 p-2 text-[10px] font-medium text-rose-700">

                          <AlertTriangle className="size-3 shrink-0 text-rose-600" />

                          <span>
                            {previewData.conflicts[0].message}
                          </span>

                        </div>
                      ) : previewData?.warnings &&
                        previewData.warnings.length > 0 ? (
                        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/90 p-2 text-[10px] font-medium text-amber-800">

                          <AlertTriangle className="size-3 shrink-0 text-amber-600" />

                          <span>
                            {previewData.warnings[0]}
                          </span>

                        </div>
                      ) : (
                        <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50/80 p-2 text-[10px] text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300">

                          <Info className="size-3 shrink-0 text-blue-500" />

                          <span>

                            {holidaysInPeriod.length > 0
                              ? `${holidaysInPeriod.length} public holiday(s) excluded (${holidaysInPeriod
                                  .map((h) => h.name)
                                  .join(", ")}).`
                              : "No public holidays fall within this period."}

                          </span>

                        </div>
                      )}

                    </div>

                  </div>

                </div>

              </section>

              {/* SECTIONS 3 & 4 */}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">

                {/* REASON FOR LEAVE */}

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
                      onChange={(e) =>
                        setReason(e.target.value)
                      }
                      maxLength={500}
                      rows={2}
                      placeholder="State reason for leave request..."
                      className="min-h-[56px] resize-none rounded-xl border-slate-200 bg-white text-xs font-medium text-slate-800 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />

                  </div>

                </section>

                {/* ATTACHMENTS */}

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

                        4. Attachments{" "}

                        {selectedTypeObject?.requiresDocument ? (
                          <span className="text-rose-600">
                            (Required)
                          </span>
                        ) : (
                          "(Optional)"
                        )}

                      </h2>

                      <span className="text-[10px] text-slate-400">
                        Max 5 MB
                      </span>

                    </div>

                    {uploadingFile ? (
                      <div className="flex h-[56px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-xs text-slate-500">

                        <Loader2 className="size-4 animate-spin text-blue-600" />

                        <span>
                          Uploading document...
                        </span>

                      </div>
                    ) : attachment ? (
                      <div className="flex h-[56px] items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3 shadow-2xs dark:border-slate-800 dark:bg-card">

                        <div className="flex min-w-0 items-center gap-2">

                          <FileText className="size-4 text-blue-600 dark:text-blue-400" />

                          <div className="min-w-0">

                            <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">

                              {attachment.originalName ||
                                attachment.fileName}

                            </p>

                            <p className="text-[10px] text-slate-400">

                              {attachment.sizeFormatted}

                            </p>

                          </div>

                        </div>

                        <div className="flex items-center gap-2">

                          <button
                            type="button"
                            onClick={() =>
                              fileInputRef.current?.click()
                            }
                            className="cursor-pointer text-[10px] font-semibold text-blue-600 hover:underline"
                          >
                            Replace
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setAttachment(null)
                            }
                            className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            title="Remove file"
                          >

                            <X className="size-3.5" />

                          </button>

                        </div>

                      </div>
                    ) : (
                      <div
                        onDragOver={(e) =>
                          e.preventDefault()
                        }
                        onDrop={handleDrop}
                        onClick={() =>
                          fileInputRef.current?.click()
                        }
                        className={cn(
                          "flex h-[56px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-3 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/20 dark:bg-slate-900/30",
                          selectedTypeObject?.requiresDocument
                            ? "border-rose-300 bg-rose-50/30"
                            : "border-slate-200 bg-slate-50/50 dark:border-slate-800"
                        )}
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
                  disabled={submitting}
                  className="h-9 cursor-pointer rounded-xl border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-card dark:text-slate-200"
                >
                  Cancel
                </Button>

                <div className="flex items-center gap-2.5">

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      void handleSaveDraft()
                    }
                    disabled={submitting}
                    className="h-9 cursor-pointer rounded-xl border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-card dark:text-slate-200"
                  >
                    Save as Draft
                  </Button>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-9 cursor-pointer gap-2 rounded-xl bg-blue-600 px-5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
                  >

                    <Send className="size-3.5" />

                    {editingRequest
                      ? "Resubmit Request"
                      : "Submit Request"}

                  </Button>

                </div>

              </div>

            </form>

          </div>

          {/* RIGHT COLUMN */}

          <div className="space-y-3.5 lg:col-span-4">

            {/* TEAM AVAILABILITY */}

            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-card">

              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">

                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  Team Availability
                </h2>

                <button
                  type="button"
                  onClick={() =>
                    setTeamCalendarOpen(true)
                  }
                  className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400"
                >
                  View Team Calendar
                </button>

              </div>

              <div className="mt-2.5 space-y-2">

                {(teamAvailability?.members &&
                teamAvailability.members.length > 0
                  ? teamAvailability.members.slice(0, 5)
                  : [
                      {
                        employeeId: "1",
                        name: "John Davis",
                        initials: "JD",
                        designation: "Line Manager",
                        isManager: true,
                        status: "AVAILABLE" as const,
                        statusText: "Available",
                      },
                      {
                        employeeId: "2",
                        name: "Sara Mohamed",
                        initials: "SM",
                        designation: "Specialist",
                        isManager: false,
                        status: "ON_LEAVE" as const,
                        statusText: "On Leave (20–22 Jan)",
                      },
                      {
                        employeeId: "3",
                        name: "Ahmed Khan",
                        initials: "AK",
                        designation: "Analyst",
                        isManager: false,
                        status: "AVAILABLE" as const,
                        statusText: "Available",
                      },
                      {
                        employeeId: "4",
                        name: "Fatima Ali",
                        initials: "FL",
                        designation: "Coordinator",
                        isManager: false,
                        status: "AVAILABLE" as const,
                        statusText: "Available",
                      },
                    ]
                ).map((member, idx) => {
                  const style =
                    AVATAR_STYLES[
                      idx % AVATAR_STYLES.length
                    ];

                  const isAvailable =
                    member.status === "AVAILABLE";

                  const isOnLeave =
                    member.status === "ON_LEAVE";

                  return (
                    <div
                      key={
                        member.employeeId ||
                        member.name
                      }
                      className="flex items-center justify-between"
                    >

                      <div className="flex items-center gap-2">

                        <div
                          className={cn(
                            "flex size-6 items-center justify-center rounded-full text-[9px] font-bold shadow-2xs",
                            style.bg,
                            style.color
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
                            isAvailable
                              ? "bg-emerald-500"
                              : isOnLeave
                                ? "bg-rose-500"
                                : "bg-amber-500"
                          )}
                        />

                        <span
                          className={
                            isAvailable
                              ? "text-emerald-600"
                              : isOnLeave
                                ? "text-rose-600"
                                : "text-amber-600"
                          }
                        >
                          {member.statusText}
                        </span>

                      </div>

                    </div>
                  );
                })}

              </div>

              <div className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 p-2 text-[10px] leading-relaxed text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300">

                <Info className="mt-0.5 size-3 shrink-0 text-emerald-600" />

                <span>
                  {teamAvailability?.summaryMessage ||
                    "Team availability verified. Colleagues' private leave reasons are never exposed."}
                </span>

              </div>

            </div>

            {/* APPROVAL ROUTE */}

            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-card">

              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">

                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  Approval Route
                </h2>

                <button
                  type="button"
                  onClick={() =>
                    setApprovalDetailsOpen(true)
                  }
                  className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400"
                >
                  View Details
                </button>

              </div>

              <div className="mt-3 space-y-0">

                {(approvalRoute.length > 0
                  ? approvalRoute
                  : [
                      {
                        stepKey: "SECTION_HEAD",
                        stage: 1,
                        role: "Section Head",
                        name: "Khalid Al Hashimi",
                        approverUserId: null,
                        status: "Pending",
                        slaHours: 48,
                      },
                      {
                        stepKey: "DEPT_HEAD",
                        stage: 2,
                        role: "Department Head",
                        name: "Fatima Al Suwaidi",
                        approverUserId: null,
                        status: "Not Started",
                        slaHours: 48,
                      },
                      {
                        stepKey: "HR",
                        stage: 3,
                        role: "HR",
                        name: "Mariam Al Zaabi",
                        approverUserId: null,
                        status: "Not Started",
                        slaHours: 72,
                      },
                    ]
                ).map((step, idx, arr) => {
                  const isPending =
                    step.status === "Pending";

                  return (
                    <div
                      key={step.stepKey || step.role}
                      className="relative flex items-center justify-between pb-3.5 last:pb-0"
                    >

                      {idx < arr.length - 1 && (
                        <span className="absolute left-3 top-5 h-[calc(100%-10px)] w-px bg-slate-200 dark:bg-slate-700" />
                      )}

                      <div className="relative z-10 flex items-center gap-2.5">

                        <div
                          className={cn(
                            "flex size-6 items-center justify-center rounded-full text-xs shadow-2xs",
                            isPending
                              ? "bg-blue-50 text-blue-600"
                              : "bg-slate-100 text-slate-500"
                          )}
                        >

                          <User
                            className={cn(
                              "size-3",
                              isPending
                                ? "text-blue-600"
                                : "text-slate-500"
                            )}
                          />

                        </div>

                        <div>

                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {step.role}
                          </p>

                          <p className="text-[10px] text-slate-500">
                            {step.name} · SLA {step.slaHours}h
                          </p>

                        </div>

                      </div>

                      <div
                        className={cn(
                          "flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          isPending
                            ? "border border-amber-200/60 bg-amber-50 text-amber-700"
                            : "border border-slate-200 bg-slate-50 text-slate-500"
                        )}
                      >

                        <Clock className="size-2.5" />

                        <span>
                          {step.status}
                        </span>

                      </div>

                    </div>
                  );
                })}

              </div>

            </div>

          </div>

        </div>

      </main>

      {/* ================================================= */}
      {/* VIEW LEAVE POLICY DIALOG */}
      {/* ================================================= */}

      <Dialog
        open={policyOpen}
        onOpenChange={setPolicyOpen}
      >

        <DialogContent className="sm:max-w-md">

          <DialogHeader>

            <DialogTitle>

              {selectedTypeObject
                ? `${selectedTypeObject.name} Policy & Rules`
                : "Leave Policy Overview"}

            </DialogTitle>

            <DialogDescription>
              Authoritative policy rules governing
              eligibility, balance deduction, and evidence.
            </DialogDescription>

          </DialogHeader>

          <div className="space-y-2.5 py-2 text-xs text-slate-600 dark:text-slate-300">

            {selectedTypeObject && (
              <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-2.5">

                <span className="font-bold text-blue-900">
                  Selected ({selectedTypeObject.name}):
                </span>{" "}

                {selectedTypeObject.description}.{" "}

                {selectedTypeObject.requiresDocument
                  ? "Supporting evidence / medical certificate is mandatory before submission."
                  : "Supporting attachment is optional."}{" "}

                {selectedTypeObject.advanceNoticeDays
                  ? `Requires ${selectedTypeObject.advanceNoticeDays} day(s) advance notice.`
                  : ""}

              </div>
            )}

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">

              <span className="font-bold text-slate-800 dark:text-slate-100">
                Authoritative Balance Rule:
              </span>{" "}

              Submitting a request reserves pending units.
              Your balance is deducted only upon final
              authoritative approval.

            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">

              <span className="font-bold text-slate-800 dark:text-slate-100">
                Working Days & Holidays:
              </span>{" "}

              Non-working weekend days and declared UAE
              public holidays are transparently excluded
              from working day calculations.

            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">

              <span className="font-bold text-slate-800 dark:text-slate-100">
                Returned & Withdrawn Requests:
              </span>{" "}

              Returned requests retain uploaded attachments
              for revision. Pending or approved requests
              before start date can be withdrawn/cancelled
              with automatic balance restoration.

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

      {/* ================================================= */}
      {/* MORE LEAVE TYPES DIALOG */}
      {/* ================================================= */}

      <Dialog
        open={allTypesOpen}
        onOpenChange={setAllTypesOpen}
      >

        <DialogContent className="sm:max-w-lg">

          <DialogHeader>

            <DialogTitle>
              More Leave Types
            </DialogTitle>

            <DialogDescription>
              Select from the remaining leave categories.
            </DialogDescription>

          </DialogHeader>

          <div className="grid max-h-[60vh] gap-2 overflow-y-auto py-2">

            {(leaveTypes.length > maxSlots
              ? leaveTypes.slice(
                  Math.max(1, maxSlots - 1)
                )
              : leaveTypes
            ).map((t) => {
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
              onClick={() =>
                setAllTypesOpen(false)
              }
            >
              Done
            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

      {/* ================================================= */}
      {/* TEAM CALENDAR DIALOG */}
      {/* ================================================= */}

      <Dialog
        open={teamCalendarOpen}
        onOpenChange={setTeamCalendarOpen}
      >

        <DialogContent className="sm:max-w-md">

          <DialogHeader>

            <DialogTitle>
              Team Schedule & Availability
            </DialogTitle>

            <DialogDescription>
              Availability context for your team without
              exposing colleagues&apos; private leave reasons.
            </DialogDescription>

          </DialogHeader>

          <div className="space-y-2 py-2">

            {(teamAvailability?.members || []).map(
              (m, idx) => {
                const style =
                  AVATAR_STYLES[
                    idx % AVATAR_STYLES.length
                  ];

                const isAvailable =
                  m.status === "AVAILABLE";

                return (
                  <div
                    key={m.employeeId || m.name}
                    className="flex items-center justify-between rounded-lg border border-slate-100 p-2 text-xs dark:border-slate-800"
                  >

                    <div className="flex items-center gap-2">

                      <span
                        className={cn(
                          "flex size-5.5 items-center justify-center rounded-full text-[9px] font-bold",
                          style.bg,
                          style.color
                        )}
                      >
                        {m.initials}
                      </span>

                      <div>

                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {m.name}
                        </span>

                        {m.designation && (
                          <p className="text-[10px] text-slate-400">
                            {m.designation}
                          </p>
                        )}

                      </div>

                    </div>

                    <span
                      className={cn(
                        "text-[11px] font-semibold",
                        isAvailable
                          ? "text-emerald-600"
                          : "text-rose-600"
                      )}
                    >
                      {m.statusText}
                    </span>

                  </div>
                );
              }
            )}

          </div>

          <DialogFooter>

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setTeamCalendarOpen(false)
              }
            >
              Close
            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

      {/* ================================================= */}
      {/* APPROVAL DETAILS DIALOG */}
      {/* ================================================= */}

      <Dialog
        open={approvalDetailsOpen}
        onOpenChange={setApprovalDetailsOpen}
      >

        <DialogContent className="sm:max-w-md">

          <DialogHeader>

            <DialogTitle>
              Approval Route Hierarchy
            </DialogTitle>

            <DialogDescription>

              Visible manager and HR approval steps
              with SLA for{" "}

              {selectedTypeObject?.name}.

            </DialogDescription>

          </DialogHeader>

          <div className="space-y-2.5 py-2 text-xs">

            {(approvalRoute.length > 0
              ? approvalRoute
              : []
            ).map((s) => (
              <div
                key={s.stepKey}
                className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800"
              >

                <div className="flex items-center justify-between">

                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    {s.stage}. {s.role} ({s.name})
                  </span>

                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                    {s.status} · SLA {s.slaHours}h
                  </span>

                </div>

                <p className="mt-1 text-slate-500">

                  {s.stepKey === "SECTION_HEAD" ||
                  s.stepKey === "LINE_MANAGER"
                    ? "Stage 1: Section Head verifies team workload and section coverage during the requested dates."
                    : s.stepKey === "DEPT_HEAD"
                      ? "Stage 2: Department Head reviews department-level operational impact and policy compliance."
                      : "Stage 3: HR finalizes policy compliance, balance deduction, and payroll reconciliation."}

                </p>

              </div>
            ))}

          </div>

          <DialogFooter>

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setApprovalDetailsOpen(false)
              }
            >
              Close
            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

      {/* ================================================= */}
      {/* CONFIRMATION / REVIEW DIALOG */}
      {/* ================================================= */}

      <Dialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);

          if (!open && currentStep === 2) {
            setCurrentStep(1);
          }
        }}
      >

        <DialogContent className="sm:max-w-md">

          <DialogHeader>

            <DialogTitle>
              Review & Confirm Leave Request
            </DialogTitle>

            <DialogDescription>
              Verify type, dates, working duration,
              and approval route before submitting.
            </DialogDescription>

          </DialogHeader>

          <div className="space-y-2.5 py-2 text-xs">

            <div className="flex justify-between border-b pb-2">

              <span className="text-slate-500">
                Leave Type:
              </span>

              <span className="font-bold text-slate-900 dark:text-slate-100">

                {selectedTypeObject?.name}

              </span>

            </div>

            <div className="flex justify-between border-b pb-2">

              <span className="text-slate-500">
                Dates:
              </span>

              <span className="font-semibold text-slate-900 dark:text-slate-100">

                {startDate
                  ? format(startDate, "dd MMM yyyy")
                  : ""}{" "}
                –{" "}

                {endDate
                  ? format(endDate, "dd MMM yyyy")
                  : startDate
                    ? format(startDate, "dd MMM yyyy")
                    : ""}

              </span>

            </div>

            <div className="flex justify-between border-b pb-2">

              <span className="text-slate-500">
                Working Duration:
              </span>

              <span className="font-semibold text-slate-900 dark:text-slate-100">

                {workingDays} Working Days ({totalDays} Calendar Days)

              </span>

            </div>

            <div className="flex justify-between border-b pb-2">

              <span className="text-slate-500">
                Approval Route:
              </span>

              <span className="font-medium text-slate-900 dark:text-slate-100">

                {approvalRoute
                  .filter((r) => r.status !== "Skipped")
                  .map((r) => `${r.role} (${r.name})`)
                  .join(" → ") || "Line Manager"}

              </span>

            </div>

            <div className="flex justify-between border-b pb-2">

              <span className="text-slate-500">
                Reason:
              </span>

              <span className="font-medium text-slate-900 dark:text-slate-100">

                {reason}

              </span>

            </div>

            {attachment && (
              <div className="flex justify-between border-b pb-2">

                <span className="text-slate-500">
                  Attachment:
                </span>

                <span className="font-medium text-slate-900 dark:text-slate-100">

                  {attachment.originalName ||
                    attachment.fileName}

                </span>

              </div>
            )}

          </div>

          <DialogFooter>

            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => {
                setConfirmOpen(false);
                setCurrentStep(1);
              }}
            >
              Back to Edit
            </Button>

            <Button
              type="button"
              disabled={submitting}
              onClick={() => void executeSubmit()}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >

              {submitting ? (
                <>

                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />

                  Submitting...

                </>
              ) : (
                "Confirm & Submit"
              )}

            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

      {/* ================================================= */}
      {/* MY LEAVE REQUESTS & HISTORY */}
      {/* ================================================= */}

      <Dialog
        open={historyOpen}
        onOpenChange={setHistoryOpen}
      >

        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">

          <DialogHeader>

            <DialogTitle>
              My Leave Requests & History
            </DialogTitle>

            <DialogDescription>
              Track effective status, revise returned
              requests (attachments retained), withdraw
              pending requests, or cancel approved future
              leave.
            </DialogDescription>

          </DialogHeader>

          <div className="space-y-3 py-2">

            {myRequests.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No leave requests recorded yet.
              </p>
            ) : (
              myRequests.map((req) => {
                const st =
                  req.requestStatus.toUpperCase();

                const isPending = [
                  "WITH_APPROVER",
                  "PENDING_APPROVAL",
                ].includes(st);

                const isReturned = [
                  "SENT_BACK",
                  "RETURNED",
                ].includes(st);

                const isDraft =
                  st === "DRAFT";

                const isApproved =
                  st === "APPROVED";

                const canCancelApproved =
                  isApproved &&
                  req.startDate >
                    format(today, "yyyy-MM-dd");

                return (
                  <div
                    key={req.leaveRequestId}
                    className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-2xs dark:border-slate-800 dark:bg-card"
                  >

                    <div className="flex flex-wrap items-center justify-between gap-2">

                      <div>

                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {req.requestNumber}
                        </span>{" "}

                        ·{" "}

                        <span className="font-semibold text-blue-700">
                          {req.leaveTypeName || "Leave"}
                        </span>

                      </div>

                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                          isApproved
                            ? "bg-emerald-100 text-emerald-800"
                            : isPending
                              ? "bg-amber-100 text-amber-800"
                              : isReturned
                                ? "bg-orange-100 text-orange-800"
                                : st === "REJECTED"
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-slate-100 text-slate-700"
                        )}
                      >
                        {req.effectiveStatusLabel ||
                          req.requestStatus}
                      </span>

                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600 dark:text-slate-300">

                      <span>

                        Dates:{" "}

                        <strong>{req.startDate}</strong>

                        {" "}to{" "}

                        <strong>{req.endDate}</strong>

                      </span>

                      <span>

                        Duration:{" "}

                        <strong>
                          {req.requestedUnits}{" "}
                          {req.entitlementUnit.toLowerCase()}
                        </strong>

                      </span>

                      {req.attachment && (
                        <span className="text-blue-600">
                          Attachment:{" "}
                          {req.attachment.originalName}
                        </span>
                      )}

                    </div>

                    {req.reason && (
                      <p className="mt-1 text-slate-500">
                        Reason: {req.reason}
                      </p>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">

                      {isDraft && (
                        <>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() =>
                              handleLoadRequestForRevision(
                                req
                              )
                            }
                          >
                            Edit Draft
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            className="h-7 bg-blue-600 text-xs text-white"
                            onClick={() =>
                              void handleSubmitExistingDraft(
                                req
                              )
                            }
                          >
                            Submit Draft
                          </Button>

                        </>
                      )}

                      {isReturned && (
                        <Button
                          type="button"
                          size="sm"
                          className="h-7 gap-1 bg-amber-600 text-xs text-white hover:bg-amber-700"
                          onClick={() =>
                            handleLoadRequestForRevision(
                              req
                            )
                          }
                        >

                          <RefreshCw className="size-3" />

                          Revise & Resubmit

                        </Button>
                      )}

                      {(isPending || isReturned) && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1 border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
                          onClick={() =>
                            void handleWithdrawRequest(req)
                          }
                        >

                          <Undo2 className="size-3" />

                          Withdraw

                        </Button>
                      )}

                      {canCancelApproved && (
                        <>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() =>
                              handleLoadRequestForRevision(
                                req
                              )
                            }
                          >
                            Change Request
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
                            onClick={() =>
                              void handleCancelApprovedRequest(
                                req
                              )
                            }
                          >
                            Cancel Approved Leave
                          </Button>

                        </>
                      )}

                    </div>

                  </div>
                );
              })
            )}

          </div>

          <DialogFooter>

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setHistoryOpen(false)
              }
            >
              Close
            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

      {/* APPROVED LEAVE DETAILS DRAWER */}

      <LeaveApprovalDetailSheet
        request={inspectedApprovedLeave}
        detailLoading={inspectedDetailLoading}
        open={inspectedApprovedLeave !== null}
        onOpenChange={(open) => {
          if (!open) {
            setInspectedApprovedLeave(null);
          }
        }}
        decisionComment=""
        onDecisionCommentChange={() => {}}
        deciding={false}
        onDecision={() => {}}
        onWithdraw={() => {}}
      />

    </div>
  );
}

// =====================================================
// MONTH VIEW CALENDAR PICKER
// =====================================================

interface MonthViewProps {
  month: Date;
  onPrev?: () => void;
  onNext?: () => void;
  showPrevNav?: boolean;
  showNextNav?: boolean;
  startDate: Date | null;
  endDate: Date | null;
  holidayDates?: Set<string>;
  approvedLeaveMap?: Map<string, LeaveRequestItem>;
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
  holidayDates,
  approvedLeaveMap,
  onSelect,
}: MonthViewProps) {
  const monthTitle = format(month, "MMMM yyyy");

  const year = month.getFullYear();

  const monthIdx = month.getMonth();

  const totalDays = getDaysInMonth(month);

  const firstDayOfWeek = getDay(
    new Date(year, monthIdx, 1)
  );

  const blanks = Array.from(
    { length: firstDayOfWeek },
    (_, i) => i
  );

  const days = Array.from(
    { length: totalDays },
    (_, i) => i + 1
  );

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
          <div
            key={w}
            className="py-0.5"
          >
            {w}
          </div>
        ))}

      </div>

      {/* DAY CELLS */}

      <div className="grid grid-cols-7 gap-y-0.5 text-center text-xs">

        {blanks.map((b) => (
          <div
            key={`blank-${b}`}
            className="h-7"
          />
        ))}

        {days.map((d) => {
          const dateObj = new Date(
            year,
            monthIdx,
            d
          );

          const isoStr = format(
            dateObj,
            "yyyy-MM-dd"
          );

          const approvedInfo =
            approvedLeaveMap?.get(isoStr);

          const isApprovedLeave =
            Boolean(approvedInfo);

          const approvedStartIso =
            approvedInfo?.startDate
              ? approvedInfo.startDate
                  .trim()
                  .slice(0, 10)
              : "";

          const approvedEndIso =
            approvedInfo?.endDate
              ? approvedInfo.endDate
                  .trim()
                  .slice(0, 10)
              : "";

          const isApprovedSingle =
            isApprovedLeave &&
            approvedStartIso === approvedEndIso;

          const isApprovedStart =
            isApprovedLeave &&
            !isApprovedSingle &&
            isoStr === approvedStartIso;

          const isApprovedEnd =
            isApprovedLeave &&
            !isApprovedSingle &&
            isoStr === approvedEndIso;

          const isApprovedMiddle =
            isApprovedLeave &&
            !isApprovedSingle &&
            !isApprovedStart &&
            !isApprovedEnd;

          const isStart =
            !isApprovedLeave &&
            startDate &&
            isSameDay(dateObj, startDate);

          const isEnd =
            !isApprovedLeave &&
            endDate &&
            isSameDay(dateObj, endDate);

          const isInRange =
            !isApprovedLeave &&
            startDate &&
            endDate &&
            isAfter(dateObj, startDate) &&
            isBefore(dateObj, endDate);

          const isCurrent =
            isToday(dateObj);

          const isWknd =
            isWeekend(dateObj) ||
            Boolean(holidayDates?.has(isoStr));

          return (
            <div
              key={`day-${d}`}
              onClick={() => onSelect(dateObj)}
              title={
                approvedInfo
                  ? `Approved: ${
                      approvedInfo.leaveTypeName ||
                      "Leave"
                    } (${approvedInfo.requestNumber}) — Click to view details`
                  : undefined
              }
              className={cn(
                "relative flex h-7 cursor-pointer items-center justify-center select-none",

                isApprovedMiddle &&
                  "bg-emerald-100/90 dark:bg-emerald-950/60",

                isApprovedMiddle &&
                  dateObj.getDay() === 0 &&
                  "rounded-l-full",

                isApprovedMiddle &&
                  dateObj.getDay() === 6 &&
                  "rounded-r-full",

                isApprovedStart &&
                  "rounded-l-full bg-emerald-100/90 dark:bg-emerald-950/60",

                isApprovedEnd &&
                  "rounded-r-full bg-emerald-100/90 dark:bg-emerald-950/60",

                isInRange &&
                  "bg-blue-100/80 dark:bg-blue-900/40",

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

                  (
                    isApprovedSingle ||
                    isApprovedStart ||
                    isApprovedEnd
                  ) &&
                    "rounded-full bg-emerald-600 font-bold text-white shadow-xs",

                  isApprovedMiddle &&
                    "font-semibold text-emerald-900 dark:text-emerald-200",

                  !isApprovedLeave &&
                    (isStart || isEnd) &&
                    "rounded-full bg-blue-600 font-bold text-white shadow-xs",

                  !isApprovedLeave &&
                    isInRange &&
                    "font-semibold text-blue-900 dark:text-blue-100",

                  !isApprovedLeave &&
                    !isStart &&
                    !isEnd &&
                    !isInRange &&
                    isCurrent &&
                    "rounded-full ring-1 ring-blue-500 font-semibold text-blue-600",

                  !isApprovedLeave &&
                    !isStart &&
                    !isEnd &&
                    !isInRange &&
                    !isCurrent &&
                    isWknd &&
                    "text-slate-400 hover:rounded-full hover:bg-slate-100 dark:text-slate-500 dark:hover:bg-slate-800",

                  !isApprovedLeave &&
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