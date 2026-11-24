"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  FileText,
  UploadCloud,
  AlertCircle,
  Lock,
  RefreshCw,
  Trash2,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getVendorInvitationDetail,
  acceptVendorInvitation,
  declineVendorInvitation,
  uploadVendorCandidate,
  withdrawVendorCandidate,
  replaceVendorCandidate,
} from "@/lib/sourcing/api";
import {
  VendorInvitationDetail,
  VendorCandidateItem,
} from "@/lib/sourcing/types";
import { formatSourcingDate } from "@/lib/sourcing/date-utils";
import { toast } from "sonner";

interface Props {
  requisitionId: string; // This is invitationId
}

export function VendorRequisitionDetailWorkspace({ requisitionId }: Props) {
  const [data, setData] = useState<VendorInvitationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Accept / Decline state
  const [accepting, setAccepting] = useState(false);
  const [declineDialogOpen, setDeclineDialogOpen] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [selectedDeclineReason, setSelectedDeclineReason] = useState<string>("");
  const [declineReasonText, setDeclineReasonText] = useState<string>("");
  const [declineError, setDeclineError] = useState<string | null>(null);

  // Upload Form state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [fullName, setFullName] = useState("");
  const [nationalityCode, setNationalityCode] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [residenceCode, setResidenceCode] = useState("");
  const [yearsExperience, setYearsExperience] = useState("");
  const [noticePeriodDays, setNoticePeriodDays] = useState("");
  const [earliestStartDate, setEarliestStartDate] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Withdraw state
  const [withdrawCandidateTarget, setWithdrawCandidateTarget] = useState<VendorCandidateItem | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);

  // Replace state
  const [replaceTarget, setReplaceTarget] = useState<VendorCandidateItem | null>(null);
  const [replaceFile, setReplaceFile] = useState<File | null>(null);
  const [replaceFullName, setReplaceFullName] = useState("");
  const [replaceNationalityCode, setReplaceNationalityCode] = useState("");
  const [replaceEmail, setReplaceEmail] = useState("");
  const [replaceMobile, setReplaceMobile] = useState("");
  const [replaceResidenceCode, setReplaceResidenceCode] = useState("");
  const [replaceYearsExperience, setReplaceYearsExperience] = useState("");
  const [replaceNoticePeriodDays, setReplaceNoticePeriodDays] = useState("");
  const [replaceEarliestStartDate, setReplaceEarliestStartDate] = useState("");
  const [replacing, setReplacing] = useState(false);
  const [replaceError, setReplaceError] = useState<string | null>(null);
  const [replaceFieldErrors, setReplaceFieldErrors] = useState<Record<string, string>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);

  const fetchDetail = useCallback(async () => {
    try {
      setError(null);
      const res = await getVendorInvitationDetail(requisitionId);
      setData(res);
      setLoading(false);
    } catch (err: unknown) {
      const apiMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(apiMsg || "Failed to load invitation detail.");
      setLoading(false);
    }
  }, [requisitionId]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        setError(null);
        const res = await getVendorInvitationDetail(requisitionId);
        if (active) {
          setData(res);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (active) {
          const apiMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
          setError(apiMsg || "Failed to load invitation detail.");
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [requisitionId]);

  const invitation = data?.invitation;
  const brief = data?.brief;
  const candidates = data?.candidates || [];
  const limits = data?.limits || { cvRemaining: 0, fileTypes: ["PDF", "DOCX"], maxSizeMb: 5 };
  const declineReasons = data?.declineReasons || [];
  const nationalities = data?.nationalities || [];
  const canAccept = data?.canAccept ?? false;
  const canDecline = data?.canDecline ?? false;
  const canUpload = data?.canUpload ?? false;
  const canWithdraw = data?.canWithdraw ?? false;
  const isOpen = invitation?.isOpen ?? false;

  // Handle error mapping into user-friendly sentence per spec
  const mapApiErrorToSentence = (err: unknown): string => {
    const errorObj = err as {
      response?: {
        data?: {
          error?: { code?: string; message?: string; details?: Record<string, unknown> };
          code?: string;
          message?: string;
          details?: Record<string, unknown>;
        };
      };
      code?: string;
      message?: string;
    };
    const errData = errorObj?.response?.data?.error || errorObj?.response?.data;
    const code = errData?.code || errorObj?.code;
    const message = errData?.message || errorObj?.message;
    const details = errData?.details;

    if (
      code === "DUPLICATE_IN_YOUR_SUBMISSIONS" ||
      (typeof message === "string" && message.includes("already in your submissions"))
    ) {
      return "This candidate is already in your submissions for this role.";
    }
    if (code === "WINDOW_CLOSED") {
      return "The deadline has passed.";
    }
    if (code === "CV_LIMIT_REACHED") {
      return "You have sent the most CVs this batch allows.";
    }
    if (code === "CANNOT_DECLINE_WITH_CVS") {
      return "Cannot decline an invitation after CVs have been submitted.";
    }
    if (code === "REASON_REQUIRED") {
      return "Please select a reason for declining.";
    }
    if (code === "FILE_REJECTED") {
      const reason = typeof details === "object" ? details?.reason : details;
      switch (reason) {
        case "TYPE":
          return "File type not accepted (PDF and DOCX only).";
        case "SIZE":
          return `File is too large (maximum ${limits.maxSizeMb} MB).`;
        case "CONTENT":
          return "File content does not match its extension.";
        case "ENCRYPTED":
          return "Encrypted or password-protected files cannot be accepted.";
        case "MACRO":
          return "Macro-enabled documents cannot be accepted.";
        default:
          return "File was rejected. Please upload a standard PDF or DOCX.";
      }
    }
    return errData?.message || "An unexpected error occurred.";
  };

  // Client side file check
  const validateFile = (file: File): string | null => {
    const maxBytes = (limits.maxSizeMb || 5) * 1024 * 1024;
    if (file.size > maxBytes) {
      return `File is too large (maximum ${limits.maxSizeMb || 5} MB).`;
    }
    const name = file.name.toLowerCase();
    const isAllowedExt = name.endsWith(".pdf") || name.endsWith(".docx");
    if (!isAllowedExt) {
      return "File type not accepted (PDF and DOCX only).";
    }
    return null;
  };

  // Accept Handler
  const handleAccept = async () => {
    try {
      setAccepting(true);
      await acceptVendorInvitation(requisitionId);
      toast.success("Invitation accepted.");
      await fetchDetail();
    } catch (err: unknown) {
      toast.error(mapApiErrorToSentence(err));
    } finally {
      setAccepting(false);
    }
  };

  // Decline Handler
  const handleDeclineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeclineReason) {
      setDeclineError("Please select a reason for declining.");
      return;
    }
    try {
      setDeclining(true);
      setDeclineError(null);
      await declineVendorInvitation(requisitionId, {
        reasonCode: selectedDeclineReason,
        reasonText: declineReasonText.trim() || undefined,
      });
      toast.success("Invitation declined.");
      setDeclineDialogOpen(false);
      await fetchDetail();
    } catch (err: unknown) {
      setDeclineError(mapApiErrorToSentence(err));
    } finally {
      setDeclining(false);
    }
  };

  // Candidate Upload Handler
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    setFieldErrors({});

    const newFieldErrors: Record<string, string> = {};
    if (!uploadFile) {
      newFieldErrors.file = "Please select a CV file to upload.";
    } else {
      const fileErr = validateFile(uploadFile);
      if (fileErr) newFieldErrors.file = fileErr;
    }

    if (!fullName.trim()) newFieldErrors.fullName = "Full name is required.";
    if (!nationalityCode) newFieldErrors.nationalityCode = "Nationality is required.";
    if (!email.trim()) newFieldErrors.email = "Email is required.";
    if (!mobile.trim()) newFieldErrors.mobile = "Mobile number is required.";

    if (Object.keys(newFieldErrors).length > 0) {
      setFieldErrors(newFieldErrors);
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", uploadFile!);
      const candidateData = {
        fullName: fullName.trim(),
        nationalityCode,
        email: email.trim(),
        mobile: mobile.trim(),
        residenceCode: residenceCode || undefined,
        yearsExperience: yearsExperience ? Number(yearsExperience) : undefined,
        noticePeriodDays: noticePeriodDays ? Number(noticePeriodDays) : undefined,
        earliestStartDate: earliestStartDate || undefined,
      };
      formData.append("data", JSON.stringify(candidateData));
      formData.append("fullName", candidateData.fullName);
      formData.append("nationalityCode", candidateData.nationalityCode);
      formData.append("email", candidateData.email);
      formData.append("mobile", candidateData.mobile);
      if (candidateData.residenceCode) formData.append("residenceCode", candidateData.residenceCode);
      if (candidateData.yearsExperience != null) formData.append("yearsExperience", String(candidateData.yearsExperience));
      if (candidateData.noticePeriodDays != null) formData.append("noticePeriodDays", String(candidateData.noticePeriodDays));
      if (candidateData.earliestStartDate) formData.append("earliestStartDate", candidateData.earliestStartDate);

      await uploadVendorCandidate(requisitionId, formData);
      toast.success("Candidate submitted successfully.");

      // Reset form
      setUploadFile(null);
      setFullName("");
      setNationalityCode("");
      setEmail("");
      setMobile("");
      setResidenceCode("");
      setYearsExperience("");
      setNoticePeriodDays("");
      setEarliestStartDate("");
      if (fileInputRef.current) fileInputRef.current.value = "";

      await fetchDetail();
    } catch (err: unknown) {
      const sentence = mapApiErrorToSentence(err);
      setUploadError(sentence);
      toast.error(sentence);
    } finally {
      setUploading(false);
    }
  };

  // Withdraw Handler
  const handleWithdrawConfirm = async () => {
    if (!withdrawCandidateTarget) return;
    try {
      setWithdrawing(true);
      await withdrawVendorCandidate(withdrawCandidateTarget.candidateId);
      toast.success("Candidate withdrawn.");
      setWithdrawCandidateTarget(null);
      await fetchDetail();
    } catch (err: unknown) {
      toast.error(mapApiErrorToSentence(err));
    } finally {
      setWithdrawing(false);
    }
  };

  // Replace Open Handler
  const handleOpenReplace = (cand: VendorCandidateItem) => {
    setReplaceTarget(cand);
    setReplaceFullName(cand.fullName);
    setReplaceNationalityCode("");
    setReplaceEmail("");
    setReplaceMobile("");
    setReplaceResidenceCode("");
    setReplaceYearsExperience("");
    setReplaceNoticePeriodDays("");
    setReplaceEarliestStartDate("");
    setReplaceFile(null);
    setReplaceError(null);
    setReplaceFieldErrors({});
    if (replaceFileInputRef.current) replaceFileInputRef.current.value = "";
  };

  // Replace Submit Handler
  const handleReplaceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replaceTarget) return;

    setReplaceError(null);
    setReplaceFieldErrors({});

    const newFieldErrors: Record<string, string> = {};
    if (!replaceFile) {
      newFieldErrors.file = "Please select a replacement CV file.";
    } else {
      const fileErr = validateFile(replaceFile);
      if (fileErr) newFieldErrors.file = fileErr;
    }

    if (!replaceFullName.trim()) newFieldErrors.fullName = "Full name is required.";
    if (!replaceNationalityCode) newFieldErrors.nationalityCode = "Nationality is required.";
    if (!replaceEmail.trim()) newFieldErrors.email = "Email is required.";
    if (!replaceMobile.trim()) newFieldErrors.mobile = "Mobile number is required.";

    if (Object.keys(newFieldErrors).length > 0) {
      setReplaceFieldErrors(newFieldErrors);
      return;
    }

    try {
      setReplacing(true);
      const formData = new FormData();
      formData.append("file", replaceFile!);
      const candidateData = {
        fullName: replaceFullName.trim(),
        nationalityCode: replaceNationalityCode,
        email: replaceEmail.trim(),
        mobile: replaceMobile.trim(),
        residenceCode: replaceResidenceCode || undefined,
        yearsExperience: replaceYearsExperience ? Number(replaceYearsExperience) : undefined,
        noticePeriodDays: replaceNoticePeriodDays ? Number(replaceNoticePeriodDays) : undefined,
        earliestStartDate: replaceEarliestStartDate || undefined,
      };
      formData.append("data", JSON.stringify(candidateData));
      formData.append("fullName", candidateData.fullName);
      formData.append("nationalityCode", candidateData.nationalityCode);
      formData.append("email", candidateData.email);
      formData.append("mobile", candidateData.mobile);
      if (candidateData.residenceCode) formData.append("residenceCode", candidateData.residenceCode);
      if (candidateData.yearsExperience != null) formData.append("yearsExperience", String(candidateData.yearsExperience));
      if (candidateData.noticePeriodDays != null) formData.append("noticePeriodDays", String(candidateData.noticePeriodDays));
      if (candidateData.earliestStartDate) formData.append("earliestStartDate", candidateData.earliestStartDate);

      await replaceVendorCandidate(replaceTarget.candidateId, formData);
      toast.success("Candidate replaced successfully.");
      setReplaceTarget(null);
      await fetchDetail();
    } catch (err: unknown) {
      setReplaceError(mapApiErrorToSentence(err));
    } finally {
      setReplacing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 w-full max-w-5xl mx-auto p-6 sm:p-8 text-center text-sm text-[var(--text-muted)]">
        Loading requirement details...
      </div>
    );
  }

  if (error || !invitation) {
    return (
      <div className="flex-1 w-full max-w-5xl mx-auto p-6 sm:p-8 space-y-4">
        <Link
          href="/vendor/requisitions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Requirements</span>
        </Link>
        <div className="p-6 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/5 text-sm text-[var(--danger)] font-medium">
          {error || "Requirement not found or access denied."}
        </div>
      </div>
    );
  }

  const cvSentCount = invitation.cvActive ?? candidates.filter(c => c.status === "SUBMITTED").length;
  const cvLimitCount = invitation.cvLimit ?? 10;
  const cvRemainingCount = limits.cvRemaining ?? Math.max(0, cvLimitCount - cvSentCount);

  return (
    <div className="flex-1 w-full max-w-5xl mx-auto p-4 sm:p-8 space-y-8">
      {/* Top Breadcrumb Link */}
      <div>
        <Link
          href="/vendor/requisitions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Requirements</span>
        </Link>
      </div>

      {/* Header and Actions */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-[var(--primary-dark)]">
              {invitation.requestNo}
            </span>
            <Badge variant="outline" className="text-xs">
              Batch {invitation.batchNo}
            </Badge>
            {invitation.status === "ACCEPTED" ? (
              <Badge className="bg-[var(--success)]/10 text-[var(--success)] border border-[var(--success)]/30 text-xs">
                Accepted
              </Badge>
            ) : invitation.status === "DECLINED" ? (
              <Badge className="bg-[var(--danger)]/10 text-[var(--danger)] border border-[var(--danger)]/30 text-xs">
                Declined
              </Badge>
            ) : (
              <Badge className="bg-[var(--warning)]/10 text-[var(--warning)] border border-[var(--warning)]/30 text-xs">
                {invitation.statusText || "No answer yet"}
              </Badge>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            {invitation.designation}
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            {invitation.level} · {invitation.positions} position{invitation.positions === 1 ? "" : "s"}
          </p>
        </div>

        {/* Accept / Decline Action Buttons */}
        <div className="flex items-center gap-2 self-start">
          {canAccept && (
            <Button
              onClick={handleAccept}
              disabled={accepting}
              size="sm"
              className="bg-[var(--primary-dark)] hover:bg-[var(--primary-dark)]/90 text-white text-xs h-9"
            >
              <Check className="size-3.5 mr-1.5" />
              <span>{accepting ? "Accepting..." : "Accept invitation"}</span>
            </Button>
          )}
          {canDecline && (
            <Button
              onClick={() => {
                setSelectedDeclineReason("");
                setDeclineReasonText("");
                setDeclineError(null);
                setDeclineDialogOpen(true);
              }}
              variant="outline"
              size="sm"
              className="text-xs h-9 border-[var(--border)] hover:bg-[var(--danger)]/10 hover:text-[var(--danger)] hover:border-[var(--danger)]/30"
            >
              <span>Decline</span>
            </Button>
          )}
        </div>
      </div>

      {/* Status Line */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 text-[var(--text-primary)]">
          <Clock className="size-4 text-[var(--primary-dark)] shrink-0" />
          <span className="font-medium">
            Deadline: {invitation.deadlineText} ({formatSourcingDate(invitation.deadlineAt)})
          </span>
        </div>
        <div className="flex items-center gap-4 text-[var(--text-secondary)]">
          <span>Batch: <strong className="text-[var(--text-primary)]">{invitation.batchNo}</strong></span>
          <span>Limit: <strong className="text-[var(--text-primary)]">{invitation.cvLimit} CVs</strong></span>
        </div>
      </div>

      {/* Requirement Brief Panel */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] uppercase tracking-wider text-[11px]">
          Requirement Brief
        </h2>
        <div className="text-xs sm:text-sm text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed bg-[var(--surface-2)]/40 p-4 rounded-lg border border-[var(--border)]/60 font-sans">
          {brief?.text || "No brief details provided."}
        </div>
      </div>

      {/* Upload Panel (6.3) */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Submit Candidate CV
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Upload candidate profiles for this requirement. The client will review submitted profiles after the collection deadline.
            </p>
          </div>
          {/* Counter */}
          <div className="bg-[var(--surface-2)] px-3 py-1.5 rounded-lg border border-[var(--border)]">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              {cvSentCount} of {cvLimitCount} sent. {cvRemainingCount} left.
            </span>
          </div>
        </div>

        {/* If Collection Ended / Closed */}
        {!isOpen || !canUpload ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-2)]/30 p-6 text-center space-y-2">
            <Lock className="size-6 text-[var(--text-muted)] mx-auto opacity-70" />
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Collection ended on {formatSourcingDate(invitation.deadlineAt)}. You can still see what you sent.
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              No further candidate submissions, replacements, or withdrawals can be accepted for this invitation.
            </p>
          </div>
        ) : (
          <form onSubmit={handleUploadSubmit} className="space-y-6">
            {/* Server Error Message */}
            {uploadError && (
              <div className="p-3.5 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-xs text-[var(--danger)] font-medium flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* File Drop & Input */}
            <div className="space-y-2">
              <Label className="text-xs font-medium text-[var(--text-primary)]">
                CV Document <span className="text-[var(--danger)]">*</span>
              </Label>
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.[0]) {
                    setUploadFile(e.dataTransfer.files[0]);
                  }
                }}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                  uploadFile
                    ? "border-[var(--primary-dark)] bg-[var(--primary-dark)]/5"
                    : "border-[var(--border)] hover:border-[var(--primary-dark)]/50 bg-[var(--surface-2)]/30"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      setUploadFile(e.target.files[0]);
                    }
                  }}
                />
                <UploadCloud className="size-8 mx-auto text-[var(--primary-dark)] mb-2" />
                {uploadFile ? (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {uploadFile.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {(uploadFile.size / (1024 * 1024)).toFixed(2)} MB · Click to choose different file
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-[var(--text-primary)]">
                      Drop CV here or click to choose
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      PDF or DOCX (max {limits.maxSizeMb} MB)
                    </p>
                  </div>
                )}
              </div>
              {fieldErrors.file && (
                <p className="text-xs font-medium text-[var(--danger)]">{fieldErrors.file}</p>
              )}
            </div>

            {/* Form Fields Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Full Name */}
              <div className="space-y-1.5">
                <Label htmlFor="upload-full-name" className="text-xs font-medium text-[var(--text-primary)]">
                  Candidate full name <span className="text-[var(--danger)]">*</span>
                </Label>
                <Input
                  id="upload-full-name"
                  placeholder="e.g. Tariq Mansoor"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-9 text-xs bg-[var(--surface)] border-[var(--border)]"
                />
                {fieldErrors.fullName && (
                  <p className="text-xs font-medium text-[var(--danger)]">{fieldErrors.fullName}</p>
                )}
              </div>

              {/* Nationality */}
              <div className="space-y-1.5">
                <Label htmlFor="upload-nationality" className="text-xs font-medium text-[var(--text-primary)]">
                  Nationality <span className="text-[var(--danger)]">*</span>
                </Label>
                <select
                  id="upload-nationality"
                  value={nationalityCode}
                  onChange={(e) => setNationalityCode(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--primary-dark)]"
                >
                  <option value="">Select nationality...</option>
                  {nationalities.map((n) => (
                    <option key={n.code} value={n.code}>
                      {n.name} ({n.code})
                    </option>
                  ))}
                </select>
                {fieldErrors.nationalityCode && (
                  <p className="text-xs font-medium text-[var(--danger)]">{fieldErrors.nationalityCode}</p>
                )}
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <Label htmlFor="upload-email" className="text-xs font-medium text-[var(--text-primary)]">
                  Email address <span className="text-[var(--danger)]">*</span>
                </Label>
                <Input
                  id="upload-email"
                  type="email"
                  placeholder="candidate@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-9 text-xs bg-[var(--surface)] border-[var(--border)]"
                />
                <p className="text-[11px] text-[var(--text-muted)] leading-tight">
                  Used only to spot duplicates. Stored in a form nobody can read back.
                </p>
                {fieldErrors.email && (
                  <p className="text-xs font-medium text-[var(--danger)]">{fieldErrors.email}</p>
                )}
              </div>

              {/* Mobile */}
              <div className="space-y-1.5">
                <Label htmlFor="upload-mobile" className="text-xs font-medium text-[var(--text-primary)]">
                  Mobile number <span className="text-[var(--danger)]">*</span>
                </Label>
                <Input
                  id="upload-mobile"
                  type="tel"
                  placeholder="+971 50 123 4567"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="h-9 text-xs bg-[var(--surface)] border-[var(--border)]"
                />
                <p className="text-[11px] text-[var(--text-muted)] leading-tight">
                  Used only to spot duplicates. Stored in a form nobody can read back.
                </p>
                {fieldErrors.mobile && (
                  <p className="text-xs font-medium text-[var(--danger)]">{fieldErrors.mobile}</p>
                )}
              </div>

              {/* Residence Country */}
              <div className="space-y-1.5">
                <Label htmlFor="upload-residence" className="text-xs font-medium text-[var(--text-primary)]">
                  Country of residence
                </Label>
                <select
                  id="upload-residence"
                  value={residenceCode}
                  onChange={(e) => setResidenceCode(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--primary-dark)]"
                >
                  <option value="">Select country (optional)...</option>
                  {nationalities.map((n) => (
                    <option key={n.code} value={n.code}>
                      {n.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Years of Experience */}
              <div className="space-y-1.5">
                <Label htmlFor="upload-exp" className="text-xs font-medium text-[var(--text-primary)]">
                  Years of experience
                </Label>
                <Input
                  id="upload-exp"
                  type="number"
                  min="0"
                  max="50"
                  placeholder="e.g. 5"
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(e.target.value)}
                  className="h-9 text-xs bg-[var(--surface)] border-[var(--border)]"
                />
              </div>

              {/* Notice Period */}
              <div className="space-y-1.5">
                <Label htmlFor="upload-notice" className="text-xs font-medium text-[var(--text-primary)]">
                  Notice period (days)
                </Label>
                <Input
                  id="upload-notice"
                  type="number"
                  min="0"
                  max="180"
                  placeholder="e.g. 30"
                  value={noticePeriodDays}
                  onChange={(e) => setNoticePeriodDays(e.target.value)}
                  className="h-9 text-xs bg-[var(--surface)] border-[var(--border)]"
                />
              </div>

              {/* Earliest Start Date */}
              <div className="space-y-1.5">
                <Label htmlFor="upload-start-date" className="text-xs font-medium text-[var(--text-primary)]">
                  Earliest start date
                </Label>
                <Input
                  id="upload-start-date"
                  type="date"
                  value={earliestStartDate}
                  onChange={(e) => setEarliestStartDate(e.target.value)}
                  className="h-9 text-xs bg-[var(--surface)] border-[var(--border)]"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2 flex justify-end">
              <Button
                type="submit"
                disabled={uploading}
                className="bg-[var(--primary-dark)] hover:bg-[var(--primary-dark)]/90 text-white text-xs h-9 px-5 w-full sm:w-auto"
              >
                {uploading ? "Submitting candidate..." : "Upload candidate CV"}
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* My CVs Table */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            My CVs
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Candidates your agency has submitted for this requirement.
          </p>
        </div>

        {candidates.length === 0 ? (
          <div className="py-12 text-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-2)]/30">
            <FileText className="size-8 text-[var(--text-muted)] mx-auto mb-2 opacity-50" />
            <p className="text-xs text-[var(--text-muted)]">
              No candidates submitted yet. Use the form above to upload profiles.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border)] overflow-hidden">
            <Table>
              <TableHeader className="bg-[var(--surface-2)]/60">
                <TableRow className="border-b border-[var(--border)]">
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Reference
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Candidate name
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Uploaded
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Status
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4 text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {candidates.map((cand) => (
                  <TableRow
                    key={cand.candidateId}
                    className="border-b border-[var(--border)]/70 hover:bg-[var(--surface-2)]/40 transition-colors"
                  >
                    <TableCell className="py-3 px-4 font-mono text-xs font-semibold text-[var(--primary-dark)]">
                      {cand.candidateRef}
                    </TableCell>
                    <TableCell className="py-3 px-4 text-xs font-medium text-[var(--text-primary)]">
                      {cand.fullName}
                      {cand.replacedByRef && (
                        <span className="block text-[11px] text-[var(--text-muted)]">
                          Replaced by {cand.replacedByRef}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                      {formatSourcingDate(cand.submittedAt)}
                    </TableCell>
                    <TableCell className="py-3 px-4">
                      {cand.status === "SUBMITTED" ? (
                        <Badge className="bg-[var(--success)]/10 text-[var(--success)] border border-[var(--success)]/30 text-xs">
                          {cand.statusText || "Submitted"}
                        </Badge>
                      ) : cand.status === "WITHDRAWN" ? (
                        <Badge variant="outline" className="border-[var(--border)] text-[var(--text-muted)] text-xs">
                          {cand.statusText || "Withdrawn"}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-[var(--border)] text-[var(--text-muted)] text-xs">
                          {cand.statusText || "Replaced"}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="py-3 px-4 text-right">
                      {cand.status === "SUBMITTED" && isOpen && canWithdraw ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenReplace(cand)}
                            className="h-7 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          >
                            <RefreshCw className="size-3 mr-1" />
                            <span>Replace</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setWithdrawCandidateTarget(cand)}
                            className="h-7 text-xs text-[var(--danger)] hover:bg-[var(--danger)]/10"
                          >
                            <Trash2 className="size-3 mr-1" />
                            <span>Withdraw</span>
                          </Button>
                        </div>
                      ) : cand.status === "SUBMITTED" ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled
                            title="The deadline has passed"
                            className="h-7 text-xs text-[var(--text-muted)] opacity-50 cursor-not-allowed"
                          >
                            <RefreshCw className="size-3 mr-1" />
                            <span>Replace</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled
                            title="The deadline has passed"
                            className="h-7 text-xs text-[var(--text-muted)] opacity-50 cursor-not-allowed"
                          >
                            <Trash2 className="size-3 mr-1" />
                            <span>Withdraw</span>
                          </Button>
                          <span className="text-xs text-[var(--text-muted)] ml-1">
                            Collection ended
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)]">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Decline Invitation Dialog */}
      <Dialog open={declineDialogOpen} onOpenChange={setDeclineDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-[var(--text-primary)]">
              Decline invitation
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)]">
              Please let DIEZ know why your agency is declining this requirement.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleDeclineSubmit} className="space-y-4 py-2">
            {declineError && (
              <div className="p-3 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-xs text-[var(--danger)] font-medium">
                {declineError}
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-xs font-medium text-[var(--text-primary)]">
                Reason <span className="text-[var(--danger)]">*</span>
              </Label>
              <div className="space-y-2">
                {declineReasons.map((r) => (
                  <label
                    key={r.code}
                    className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                      selectedDeclineReason === r.code
                        ? "border-[var(--primary-dark)] bg-[var(--primary-dark)]/5 font-medium text-[var(--text-primary)]"
                        : "border-[var(--border)] hover:bg-[var(--surface-2)]/50 text-[var(--text-secondary)]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="declineReason"
                      value={r.code}
                      checked={selectedDeclineReason === r.code}
                      onChange={(e) => setSelectedDeclineReason(e.target.value)}
                      className="mt-0.5 accent-[var(--primary-dark)]"
                    />
                    <span>{r.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="decline-notes" className="text-xs font-medium text-[var(--text-primary)]">
                Additional context {selectedDeclineReason === "OTHER" && <span className="text-[var(--danger)]">*</span>}
              </Label>
              <Input
                id="decline-notes"
                placeholder="Provide additional details..."
                value={declineReasonText}
                onChange={(e) => setDeclineReasonText(e.target.value)}
                className="text-xs bg-[var(--surface)] border-[var(--border)]"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDeclineDialogOpen(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={declining}
                variant="destructive"
                size="sm"
                className="text-xs"
              >
                {declining ? "Declining..." : "Decline invitation"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Withdraw Confirmation Dialog */}
      <Dialog
        open={!!withdrawCandidateTarget}
        onOpenChange={(open) => !open && setWithdrawCandidateTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-[var(--text-primary)]">
              Withdraw candidate
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)]">
              Are you sure you want to withdraw{" "}
              <strong className="text-[var(--text-primary)]">
                {withdrawCandidateTarget?.fullName} ({withdrawCandidateTarget?.candidateRef})
              </strong>
              ? This will free a CV submission slot for your agency.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setWithdrawCandidateTarget(null)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={withdrawing}
              onClick={handleWithdrawConfirm}
              variant="destructive"
              size="sm"
              className="text-xs"
            >
              {withdrawing ? "Withdrawing..." : "Confirm withdraw"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Replace Candidate Modal Dialog */}
      <Dialog
        open={!!replaceTarget}
        onOpenChange={(open) => !open && setReplaceTarget(null)}
      >
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-[var(--text-primary)]">
              Replace candidate
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)]">
              Submit a replacement candidate for{" "}
              <strong className="text-[var(--text-primary)]">{replaceTarget?.fullName}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleReplaceSubmit} className="space-y-4 py-2">
            {replaceError && (
              <div className="p-3 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-xs text-[var(--danger)] font-medium">
                {replaceError}
              </div>
            )}

            {/* Replace File */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[var(--text-primary)]">
                New CV document <span className="text-[var(--danger)]">*</span>
              </Label>
              <div
                onClick={() => replaceFileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
                  replaceFile
                    ? "border-[var(--primary-dark)] bg-[var(--primary-dark)]/5"
                    : "border-[var(--border)] hover:border-[var(--primary-dark)]/50 bg-[var(--surface-2)]/30"
                }`}
              >
                <input
                  ref={replaceFileInputRef}
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) setReplaceFile(e.target.files[0]);
                  }}
                />
                <UploadCloud className="size-6 mx-auto text-[var(--primary-dark)] mb-1" />
                {replaceFile ? (
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    {replaceFile.name}
                  </p>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    Choose new PDF or DOCX file (max {limits.maxSizeMb} MB)
                  </p>
                )}
              </div>
              {replaceFieldErrors.file && (
                <p className="text-xs font-medium text-[var(--danger)]">{replaceFieldErrors.file}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Full Name */}
              <div className="space-y-1">
                <Label htmlFor="replace-name" className="text-xs font-medium text-[var(--text-primary)]">
                  Candidate full name <span className="text-[var(--danger)]">*</span>
                </Label>
                <Input
                  id="replace-name"
                  value={replaceFullName}
                  onChange={(e) => setReplaceFullName(e.target.value)}
                  className="h-8 text-xs bg-[var(--surface)] border-[var(--border)]"
                />
                {replaceFieldErrors.fullName && (
                  <p className="text-xs font-medium text-[var(--danger)]">{replaceFieldErrors.fullName}</p>
                )}
              </div>

              {/* Nationality */}
              <div className="space-y-1">
                <Label htmlFor="replace-nat" className="text-xs font-medium text-[var(--text-primary)]">
                  Nationality <span className="text-[var(--danger)]">*</span>
                </Label>
                <select
                  id="replace-nat"
                  value={replaceNationalityCode}
                  onChange={(e) => setReplaceNationalityCode(e.target.value)}
                  className="w-full h-8 px-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-primary)]"
                >
                  <option value="">Select nationality...</option>
                  {nationalities.map((n) => (
                    <option key={n.code} value={n.code}>
                      {n.name}
                    </option>
                  ))}
                </select>
                {replaceFieldErrors.nationalityCode && (
                  <p className="text-xs font-medium text-[var(--danger)]">{replaceFieldErrors.nationalityCode}</p>
                )}
              </div>

              {/* Email */}
              <div className="space-y-1">
                <Label htmlFor="replace-email" className="text-xs font-medium text-[var(--text-primary)]">
                  Email address <span className="text-[var(--danger)]">*</span>
                </Label>
                <Input
                  id="replace-email"
                  type="email"
                  placeholder="New email"
                  value={replaceEmail}
                  onChange={(e) => setReplaceEmail(e.target.value)}
                  className="h-8 text-xs bg-[var(--surface)] border-[var(--border)]"
                />
                {replaceFieldErrors.email && (
                  <p className="text-xs font-medium text-[var(--danger)]">{replaceFieldErrors.email}</p>
                )}
              </div>

              {/* Mobile */}
              <div className="space-y-1">
                <Label htmlFor="replace-mobile" className="text-xs font-medium text-[var(--text-primary)]">
                  Mobile number <span className="text-[var(--danger)]">*</span>
                </Label>
                <Input
                  id="replace-mobile"
                  type="tel"
                  placeholder="+971 50 000 0000"
                  value={replaceMobile}
                  onChange={(e) => setReplaceMobile(e.target.value)}
                  className="h-8 text-xs bg-[var(--surface)] border-[var(--border)]"
                />
                {replaceFieldErrors.mobile && (
                  <p className="text-xs font-medium text-[var(--danger)]">{replaceFieldErrors.mobile}</p>
                )}
              </div>
            </div>

            <p className="text-[11px] text-[var(--text-muted)] leading-tight pt-1">
              Used only to spot duplicates. Stored in a form nobody can read back.
            </p>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReplaceTarget(null)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={replacing}
                className="bg-[var(--primary-dark)] hover:bg-[var(--primary-dark)]/90 text-white text-xs"
              >
                {replacing ? "Replacing..." : "Replace candidate"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
