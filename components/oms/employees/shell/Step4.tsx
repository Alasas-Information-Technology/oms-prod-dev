"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  AlertCircle,
  CheckCircle,
  FileText,
  Loader2,
  Clock,
  Trash,
  Edit,
} from "lucide-react";
import { cn } from "@/components/ui/utils";
import { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import { FORM_STEPS, STEP_BY_ID } from "@/lib/employees/form/steps";
import { FileDropZone } from "@/components/oms/employees/form-kit/FileDropZone";
import { SegmentedChoice } from "@/components/oms/employees/form-kit/SegmentedChoice";
import { ChipGroup } from "@/components/oms/employees/form-kit/ChipGroup";
import { YesNoSwitch } from "@/components/oms/employees/form-kit/YesNoSwitch";
import { SearchableCombobox } from "@/components/oms/employees/form-kit/SearchableCombobox";
import { MoneyNumberField } from "@/components/oms/employees/form-kit/MoneyNumberField";
import { AutoGrowTextarea } from "@/components/oms/employees/form-kit/AutoGrowTextarea";

export interface Step4Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, string>;
  stepProgress: Record<number, any>;
}

export function Step4({ state, sectionStates, stepProgress }: Step4Props) {
  const activeStepDef = STEP_BY_ID.get(state.ui.activeStep);
  if (!activeStepDef || activeStepDef.id !== 4) return null;

  const router = useRouter();
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>("");
  const [expiryFilter, setExpiryFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  // In-memory files held until create
  const [draftFiles, setDraftFiles] = useState<
    Array<{ id: string; name: string; type: string; size: number }>
  >([]);
  const [undoStack, setUndoStack] = useState<
    Array<{ type: "delete" | "classify"; fileId: string; document: any; timestamp: number }>
  >([]);

  // Add to undo stack
  const addUndo = useCallback(
    (action: "delete" | "classify", fileId: string, document?: any) => {
      setUndoStack((prev) => [
        ...prev,
        { type: action, fileId, document, timestamp: Date.now() },
      ]);
      setUndoStack(prev => prev.slice(-5));
    },
    []
  );

  // Undo last action
  const handleUndo = useCallback(() => {
    const last = undoStack[undoStack.length - 1];
    if (!last) return;

    if (last.type === "delete") {
      setDraftFiles((prev) => [...prev, last.document]);
      setLiveAnnouncement(`Undid deletion of ${last.document.name}`);
    } else if (last.type === "classify") {
      setLiveAnnouncement(`Undid classification of ${last.document.name}`);
    }
    setUndoStack(prev => prev.slice(0, -1));
  }, [undoStack]);

  // Draft files management
  const [classificationMode, setClassificationMode] = useState<
    "all" | "linked" | "unlinked"
  >("all");

  // Handle file drop
  const handleFileDrop = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const newDoc = {
        id: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: file.name,
        type: file.type,
        size: file.size,
        status: "pending",
        classification: "to_classify" as const,
        linkedPerson: null,
        expiryDate: null,
        notes: "",
      };
      setDraftFiles((prev) => [...prev, newDoc]);
      setLiveAnnouncement(`Added ${file.name} to documents`);
    };
    reader.readAsText(file);
  }, []);

  // Handle classify action
  const handleClassify = useCallback(
    (fileId: string, classification: string, linkedPerson?: string, expiryDate?: string, notes?: string) => {
      setDraftFiles((prev) =>
        prev.map((doc) =>
          doc.id === fileId
            ? { ...doc, status: "classified", classification, linkedPerson, expiryDate, notes }
            : doc
        )
      );
      addUndo("classify", fileId);
      setLiveAnnouncement(`Classified document as ${classification}`);
    },
    [addUndo]
  );

  // Handle delete with undo
  const handleDelete = useCallback((fileId: string) => {
    const docToRemove = draftFiles.find((d) => d.id === fileId);
    if (!docToRemove) return;

    setDraftFiles((prev) => prev.filter((d) => d.id !== fileId));
    addUndo("delete", fileId, docToRemove);
    setLiveAnnouncement(`Removed ${docToRemove.name}. Undo available.`);
  }, [draftFiles, addUndo]);

  // Compute recommended documents
  const recommendedDocs = [
    { key: "contract", label: "Employment contract", required: true },
    { key: "id_document", label: "ID document", required: true },
    { key: "proof_of_address", label: "Proof of address", required: false },
    { key: "medical_certificate", label: "Medical certificate", required: false },
    { key: "bank_statements", label: "Bank statements", required: false },
  ];

  // Full name preview
  const fullName = `${state.data.employee.title || ""} ${state.data.employee.firstName || ""} ${
    state.data.employee.middleName || ""
  } ${state.data.employee.lastName || ""}`.trim();

  // Live announcement
  useEffect(() => {
    const announce = () => {
      const targetStep = STEP_BY_ID.get(state.ui.activeStep);
      if (targetStep) {
        const sectionsDone = stepProgress[state.ui.activeStep]?.completedSections || 0;
        const totalSections = targetStep.sections.length;
        setLiveAnnouncement(
          `Step 4 of 6: Documents. ${sectionsDone} of ${totalSections} sections done.`
        );
      }
    };
    announce();
  }, [state.ui.activeStep, stepProgress]);

  return (
    <div className="min-h-screen bg-[#fafaf8] text-[#1a1f3d] font-sans">
      {/* Live region for screen readers */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>

      {/* Page Header */}
      <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium text-slate-700">
              Step 4 of 6: Documents
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Step 4 of {FORM_STEPS.length}
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs font-medium text-slate-500">
              {stepProgress[4]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} done
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* LEFT: Vertical Rail (Desktop) */}
          <div className="hidden lg:block space-y-2">
            <VerticalRail
              steps={FORM_STEPS}
              activeStep={state.ui.activeStep}
              onSelectStep={(stepId) => setActiveStep(stepId)}
              stepProgress={stepProgress}
              sectionStates={sectionStates}
            />
          </div>

          {/* MIDDLE: Content Workspace */}
          <div className="lg:flex-1 min-w-0 space-y-6">

            {/* Step 4 Header */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-xl font-bold text-[#252d55] mb-2">Documents</h2>
              <p className="text-sm text-slate-500">
                Supporting documents for employee onboarding.
              </p>
            </div>

            {/* Documents Drop Zone */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs mb-4">
              <h3 className="text-base font-bold text-[#1a1f3d] mb-3">Upload documents</h3>

              <FileDropZone
                label="Drag & drop files or browse (PDF, JPG, PNG max 10MB)"
                acceptedTypes={["application/pdf", "image/jpeg", "image/png"]}
                maxSizeMB={10}
                value={null}
                onChange={handleFileDrop}
                showRequired={false}
              />

              <p className="text-xs text-slate-500 mt-2">
                Files are held in memory until employee creation.
              </p>

              {/* Uploaded files summary */}
              {draftFiles.length > 0 && (
                <div className="mt-4 p-3 bg-slate-50 rounded border border-slate-200">
                  <p className="text-sm font-medium text-slate-700">
                    {draftFiles.length} file{s draftFiles.length !== 1 ? "s" : ""} uploaded
                  </p>
                  {draftFiles.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center gap-2 py-1 border-b border-slate-100 last:border-0"
                    >
                      <span className="text-sm font-medium text-slate-700">
                        {file.name}
                      </span>
                      <span className="text-xs text-slate-500">
                        {((file.size / 1024 / 1024).toFixed(1))} MB
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(file.id)}
                        className="ml-auto text-xs text-rose-500 hover:text-rose-700"
                        title="Remove"
                      >
                        Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUndo()}
                        className="ml-1 text-xs text-blue-500 hover:text-blue-700"
                        title="Undo"
                        disabled={undoStack.length === 0}
                      >
                        Undo
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Classification filters */}
              {draftFiles.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <SegmentedChoice
                    options={["All", "To classify", "Linked"]}
                    selected={classificationMode}
                    onChange={(val) =>
                      setClassificationMode(
                        val === "All"
                          ? "all"
                          : val === "To classify"
                            ? "to_classify"
                            : "linked"
                      )
                    }
                    showRequired={false}
                  />
                  <SegmentedChoice
                    options={["Expired", "Valid", "Near expiry"]}
                    selected={expiryFilter || "All"}
                    onChange={(val) => setExpiryFilter(val || null)}
                    showRequired={false}
                  />
                  <SegmentedChoice
                    options={["Active", "Inactive"]}
                    selected={statusFilter || "All"}
                    onChange={(val) => setStatusFilter(val || null)}
                    showRequired={false}
                  />
                </div>
              )}
            </div>

            {/* To classify rows */}
            {sectionStates.identity !== "not_applicable" && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs mb-4">
                <h3 className="text-base font-bold text-[#1a1f3d] mb-3">To classify</h3>
                <p className="text-xs text-slate-500 mb-2">
                  Documents needing classification before filing.
                </p>

                {draftFiles.length === 0 && (
                  <p className="text-sm text-slate-500">
                    No documents pending classification.
                  </p>
                )}

                {draftFiles.length > 0 && (
                  <div className="space-y-2">
                    {draftFiles.map((file) => (
                      <div
                        key={file.id}
                        className="p-3 border rounded border-slate-200 bg-slate-50 mb-2"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <svg
                              className="h-4 w-4 text-slate-400"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                            >
                              <path
                                fillRule="evenodd"
                                d="M9 5a1 1 0 011 1v3a1 1 0 11-2 0V5a1 1 0 011-1zm-.5 4.99a1.5 1.5 0 000 3h7a1.5 1.5 0 100-3h-7zM8 10a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V10zm8-2a2 2 0 01-2-2H6a2 2 0 01-2 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2a2 2 0 012-2zM4 14a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2zm12 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V14zM12 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H12a2 2 0 01-2-2v-2zm0 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H12a2 2 0 01-2-2v-2z"
                                clipRule="evenodd"
                              />
                            </svg>
                            <span className="text-sm font-medium text-slate-700">
                              {file.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 text-xs">
                            <span className="text-slate-500">•</span>
                            <span className="text-slate-500/700">
                              {file.size / 1024 / 1024 : 1} KB
                            </span>
                          </div>
                        </div>

                        {/* Classification inline form */}
                        <div className="grid grid-cols-3 gap-2 mt-2">
                          <SegmentedChoice
                            options={["ID", "Address", "Medical", "Financial", "Other"]}
                            selected={file.classification || "Other"}
                            onChange={(val) =>
                              handleClassify(
                                file.id,
                                val as "ID" | "Address" | "Medical" | "Financial" | "Other",
                                file.linkedPerson,
                                file.expiryDate,
                                file.notes
                              )
                            }
                            showRequired={false}
                          />
                          {/* Linked person */}
                          <SearchableCombobox
                            options={["Self", "Spouse", "Child", "Parent", "Emergency contact"]}
                            value={file.linkedPerson || "Self"}
                            onChange={(val) =>
                              handleClassify(
                                file.id,
                                file.classification || "Other",
                                val as "Self" | "Spouse" | "Child" | "Parent" | "Emergency contact",
                                file.expiryDate,
                                file.notes
                              )
                            }
                            showRequired={false}
                          />
                          {/* Expiry chip */}
                          {file.expiryDate && (
                            <ChipGroup
                              options={
                                [
                                  { label: "No expiry", value: "no_expiry" },
                                  { label: "30 days", value: "30d" },
                                  { label: "60 days", value: "60d" },
                                  { label: "90 days", value: "90d" },
                                  { label: "120 days", value: "120d" },
                                ]
                              }
                              selected={
                                file.expiryDate === "no_expiry"
                                  ? "no_expiry"
                                  : file.expiryDate.endsWith("30")
                                    ? "30d"
                                    : file.expiryDate.endsWith("60")
                                      ? "60d"
                                      : file.expiryDate.endsWith("90")
                                        ? "90d"
                                        : file.expiryDate.endsWith("120")
                                          ? "120d"
                                          : "Other"
                              }
                              onChange={(val) => {
                                const expiryMap: Record<string, string> = {
                                  "no_expiry": "no expiry",
                                  "30d": "30 days",
                                  "60d": "60 days",
                                  "90d": "90 days",
                                  "120d": "120 days",
                                };
                                handleClassify(
                                  file.id,
                                  file.classification || "Other",
                                  file.linkedPerson,
                                  expiryMap[val as keyof typeof expiryMap] || String(val),
                                  file.notes
                                );
                              }}
                              showRequired={false}
                            />
                          )}

                          {/* Expiry date input */}
                          {!file.expiryDate && (
                            <input
                              type="date"
                              value={file.expiryDate || ""}
                              onChange={(e) =>
                                handleClassify(
                                  file.id,
                                  file.classification || "Other",
                                  file.linkedPerson,
                                  e.target.value || null,
                                  file.notes
                                )
                              }
                              className="self-center rounded border border-slate-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                              placeholder="Expiry date"
                            />
                          )}

                          {/* Notes */}
                          <AutoGrowTextarea
                            label="Notes"
                            helperText="Optional notes about this document"
                            defaultValue={file.notes || ""}
                            onChange={(val) =>
                              handleClassify(
                                file.id,
                                file.classification || "Other",
                                file.linkedPerson,
                                file.expiryDate,
                                val
                              )
                            }
                            showRequired={false}
                            rows={1}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Recommended documents checklist */}
                {draftFiles.length > 0 && (
                  <div className="mt-4 p-3 bg-slate-50 rounded border border-slate-200">
                    <p className="text-sm font-medium text-slate-700 mb-2">
                      Recommended documents checklist
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {recommendedDocs.map((rec) => (
                        <div
                          key={rec.key}
                          className={cn(
                            "flex items-center gap-2 px-2 py-1 rounded border",
                            draftFiles.some((f) => f.classification === rec.key)
                              ? "bg-blue-50 border-blue-200"
                              : "border-slate-300 text-slate-500"
                        )}
                        >
                          <input
                            type="checkbox"
                            checked={draftFiles.some((f) => f.classification === rec.key)}
                            className="rounded bg-slate-200 p-1"
                            disabled
                          />
                          <span className="text-sm font-medium text-slate-700">
                            {rec.label}{rec.required && <span className="ml-1 text-xs font-semibold text-rose-600">*</span>}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Explanatory note */}
                <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
                  <p className="text-xs text-blue-700">
                    <strong>Note:</strong> Documents uploaded here are held in memory only and will be
                    associated with the employee record upon successful creation. If the creation is
                    cancelled, uploaded files will be cleared.
                  </p>
                </div>
              </div>

              {/* RIGHT: Summary Panel (Desktop >= 1280px) */}
              <div className="lg:block hidden xl:block shrink-0">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sticky top-64">
                  <h3 className="text-lg font-bold text-[#1a1f3d] mb-4">
                    Documents summary
                  </h3>
                  <p className="text-sm text-slate-500 mb-3">
                    Supporting documents for employee creation
                  </p>

                  {/* Uploaded files count */}
                  {draftFiles.length > 0 && (
                    <div className="mb-3 p-2 bg-slate-50 rounded border border-slate-200">
                      <p className="text-xs text-slate-600">Uploaded files</p>
                      <p className="text-sm font-medium text-slate-700">
                        {draftFiles.length} file{s draftFiles.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                  )}

                  {/* Classification summary */}
                  {draftFiles.length > 0 && (
                    <div className="mb-3 p-2 bg-slate-50 rounded border border-slate-200">
                      <p className="text-xs text-slate-600">Classification</p>
                      <p className="text-sm font-medium text-slate-700">
                        {draftFiles.filter((f) => f.classification === "to_classify").length} to classify ·
                        {draftFiles.filter((f) => f.classification !== "to_classify").length} classified
                      </p>
                    </div>
                  )}

                  {/* Expiry summary */}
                  {draftFiles.length > 0 && (
                    <div className="mb-3 p-2 bg-slate-50 rounded border border-slate-200">
                      <p className="text-xs text-slate-600">Expiry status</p>
                      <p className="text-sm font-medium text-slate-700">
                        {expiryFilter ? `${expiryFilter} filter active` : "No expiry tracking"}
                      </p>
                    </div>
                  )}

                  {/* Recommended checklist */}
                  {draftFiles.length > 0 && (
                    <div className="mb-3 p-2 bg-slate-50 rounded border border-slate-200">
                      <p className="text-xs text-slate-600">Recommended</p>
                      <p className="text-sm font-medium text-slate-700">
                        {recommendedDocs.filter((r) =>
                          draftFiles.some((f) => f.classification === r.key)
                        ).length} of {recommendedDocs.length} checked
                      </p>
                    </div>
                  )}

                  {/* Progress */}
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs text-slate-500">Progress</p>
                    <p className="text-sm font-bold text-blue-700">
                      {stepProgress[4]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} sections
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: Summary Panel (Desktop >= 1280px) - end */}
          </div>
        </div>
      </main>

      {/* Sticky Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row justify-between items-start gap-3">
          <button
            type="button"
            onClick={() => router.push("/app/employees")}
            className="flex-1 sm:min-w-[140px] px-4 py-2 rounded-lg bg-slate-50 text-slate-600 font-medium hover:bg-slate-100 transition-colors"
          >
            Back to employees
          </button>

          <button
            type="button"
            onClick={() => setActiveStep(5)}
            className="sm:ml-2 flex-1 sm:min-w-[140px] px-4 py-2 rounded-lg bg-amber-50 text-amber-700 font-medium hover:bg-amber-100 transition-colors"
          >
            Skip for now
          </button>

          <button
            type="button"
            onClick={() => router.push("/app/employees/" + state.data.employee.employeeId + "/overview")}
            className="sm:ml-2 flex-1 sm:min-w-[140px] px-4 py-2 rounded-lg bg-[#252d55] text-white font-medium hover:bg-[#1a1e38] transition-colors"
          >
            Continue to Benefits →
          </button>
        </div>
      </footer>
    </div>
  );
}