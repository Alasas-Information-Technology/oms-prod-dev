"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import { getSourcingSettings, updateSourcingSettings } from "@/lib/sourcing/api";
import {
  SourcingSettingsResponse,
  SourcingSettingItem,
} from "@/lib/sourcing/types";
import { TemplateEditor } from "@/components/sourcing/settings/TemplateEditor";
import { IntegerListEditor } from "@/components/sourcing/settings/IntegerListEditor";
import { SettingsSaveBar } from "@/components/sourcing/settings/SettingsSaveBar";
import {
  SettingsReviewDialog,
  SettingDiff,
} from "@/components/sourcing/settings/SettingsReviewDialog";
import { SettingsHistoryDialog } from "@/components/sourcing/settings/SettingsHistoryDialog";
import {
  AlertCircle,
  ExternalLink,
  History,
  Info,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

interface ApiErrorShape {
  response?: {
    status?: number;
    data?: {
      message?: string;
      details?: {
        errors?: Array<{ key: string; message: string }>;
      };
    };
  };
}

export default function SourcingSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<SourcingSettingsResponse | null>(null);
  const [baselineValues, setBaselineValues] = useState<Record<string, unknown>>({});
  const [currentValues, setCurrentValues] = useState<Record<string, unknown>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [conflictError, setConflictError] = useState<string | null>(null);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Load configuration from API
  const reloadSettings = useCallback(async () => {
    setLoading(true);
    setConflictError(null);
    setFieldErrors({});
    try {
      const data = await getSourcingSettings();
      setConfig(data);
      const valMap: Record<string, unknown> = {};
      for (const g of data.groups || []) {
        for (const s of g.settings || []) {
          valMap[s.key] = s.value;
        }
      }
      setBaselineValues(valMap);
      setCurrentValues(valMap);
    } catch (err: unknown) {
      console.error("Failed to reload sourcing settings:", err);
      const error = err as ApiErrorShape;
      toast.error(error.response?.data?.message || "Failed to reload sourcing settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    getSourcingSettings()
      .then((data) => {
        if (!mounted) return;
        setConfig(data);
        const valMap: Record<string, unknown> = {};
        for (const g of data.groups || []) {
          for (const s of g.settings || []) {
            valMap[s.key] = s.value;
          }
        }
        setBaselineValues(valMap);
        setCurrentValues(valMap);
      })
      .catch((err: unknown) => {
        console.error("Failed to load sourcing settings:", err);
        const error = err as ApiErrorShape;
        toast.error(error.response?.data?.message || "Failed to load sourcing settings.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Compute diffs between baseline and current
  const diffs: SettingDiff[] = useMemo(() => {
    if (!config) return [];
    const list: SettingDiff[] = [];
    const settingMap = new Map<string, SourcingSettingItem>();
    for (const g of config.groups || []) {
      for (const s of g.settings || []) {
        settingMap.set(s.key, s);
      }
    }

    for (const [key, currentVal] of Object.entries(currentValues)) {
      const baseVal = baselineValues[key];
      const setting = settingMap.get(key);
      const isChanged =
        JSON.stringify(currentVal) !== JSON.stringify(baseVal);

      if (isChanged && setting) {
        list.push({
          key,
          label: setting.label,
          oldValue: baseVal,
          newValue: currentVal,
        });
      }
    }
    return list;
  }, [config, baselineValues, currentValues]);

  const isDirty = diffs.length > 0;

  // Leave page guard
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isDirty]);

  // Discard all changes
  const handleDiscard = () => {
    setCurrentValues({ ...baselineValues });
    setFieldErrors({});
  };

  // Field change handler
  const handleFieldChange = (key: string, val: unknown) => {
    setCurrentValues((prev) => ({
      ...prev,
      [key]: val,
    }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  // Submit changes with audit reason
  const handleConfirmSave = async (reason: string) => {
    if (!config) return;
    setIsSaving(true);
    setFieldErrors({});
    setConflictError(null);

    const changedPayload: Record<string, unknown> = {};
    for (const diff of diffs) {
      changedPayload[diff.key] = diff.newValue;
    }

    try {
      const response = await updateSourcingSettings({
        settings: changedPayload,
        reason,
        revision: config.revision,
      });

      toast.success("Sourcing settings saved successfully.");
      setReviewOpen(false);
      setConfig(response);

      const valMap: Record<string, unknown> = {};
      for (const g of response.groups || []) {
        for (const s of g.settings || []) {
          valMap[s.key] = s.value;
        }
      }
      setBaselineValues(valMap);
      setCurrentValues(valMap);
    } catch (err: unknown) {
      const error = err as ApiErrorShape;
      const status = error.response?.status;
      const data = error.response?.data;

      if (status === 409) {
        setConflictError(
          data?.message || "Settings have been modified by another user. Please reload."
        );
        toast.error("Settings conflict: modified by another user.");
        setReviewOpen(false);
      } else if (status === 422) {
        const errors = data?.details?.errors || [];
        const errMap: Record<string, string> = {};
        for (const e of errors) {
          errMap[e.key] = e.message;
        }
        setFieldErrors(errMap);
        toast.error("Validation failed. Please review highlighted settings.");
        setReviewOpen(false);
      } else {
        toast.error(data?.message || "Failed to save settings.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] text-[var(--text-muted)]">
        <Loader2 className="size-8 animate-spin text-teal-600 mb-3" />
        <span className="text-sm font-medium">Loading Sourcing Settings...</span>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="p-8 text-center text-sm text-red-600">
        Unable to load sourcing settings. Please check your permissions or network.
      </div>
    );
  }

  const canManage = config.canManage;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-base)]">
      {/* ─── Header ──────────────────────────────────────────────────────── */}
      <header className="border-b border-[var(--border)] bg-[var(--surface-1)] px-6 py-6">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                Sourcing Registry
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                rev: {config.revision}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight mt-1">
              Sourcing Settings &amp; Governance
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              Configure operational response windows, CV batch limits, vendor notifications, brief templates, and data retention rules.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-1)] text-xs font-semibold text-[var(--text-primary)] transition-colors min-h-[44px] cursor-pointer"
            >
              <History className="size-4 text-teal-600 dark:text-teal-400" />
              <span>Audit History</span>
            </button>

            <Link
              href="/app/settings/requisitions"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/60 hover:bg-[var(--surface-2)] text-xs font-semibold text-teal-700 dark:text-teal-300 transition-colors min-h-[44px]"
            >
              <span>Requisition Settings</span>
              <ExternalLink className="size-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* ─── Read-Only Notice (if user has SOURCING_VIEW_ALL but not MANAGE) ─ */}
      {!canManage && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800 px-6 py-2.5">
          <div className="mx-auto max-w-7xl flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
            <ShieldAlert className="size-4 shrink-0" />
            <span>
              <strong>Read-only view:</strong> You have permission to view sourcing settings (`SOURCING_VIEW_ALL`), but cannot modify values. Requires `SOURCING_SETTINGS_MANAGE`.
            </span>
          </div>
        </div>
      )}

      {/* ─── 409 Concurrency Conflict Alert Banner ───────────────────────── */}
      {conflictError && (
        <div className="bg-red-50 dark:bg-red-950/40 border-b border-red-200 dark:border-red-800 px-6 py-3">
          <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-red-800 dark:text-red-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0 text-red-600" />
              <span>{conflictError}</span>
            </div>
            <button
              type="button"
              onClick={reloadSettings}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-600 text-white font-bold hover:bg-red-700 transition-colors cursor-pointer"
            >
              <RefreshCw className="size-3.5" />
              <span>Reload Latest Settings</span>
            </button>
          </div>
        </div>
      )}

      {/* ─── Main Content Container ──────────────────────────────────────── */}
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-8 pb-32 space-y-8">
        {(config.groups || []).map((group) => {
          return (
            <section
              key={group.key}
              data-testid={`settings-group-${group.key.toLowerCase()}`}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-1)] shadow-xs overflow-hidden"
            >
              <div className="border-b border-[var(--border)] bg-[var(--surface-2)]/50 px-6 py-3.5">
                <h2 className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
                  {group.label}
                </h2>
              </div>

              <div className="p-6 space-y-6 divide-y divide-[var(--border)]">
                {group.settings.map((setting) => {
                  const currentValue = currentValues[setting.key];
                  const error = fieldErrors[setting.key];
                  const isRetentionGroup = group.key === "RETENTION";
                  const isEmailGroup = group.key === "EMAIL";

                  return (
                    <div
                      key={setting.key}
                      className={`pt-6 first:pt-0 ${
                        setting.type === "template" ? "space-y-4" : "grid grid-cols-1 md:grid-cols-3 gap-4 items-start"
                      }`}
                    >
                      {/* Left Side: Label & Description */}
                      <div className={setting.type === "template" ? "space-y-1" : "md:col-span-1 space-y-1"}>
                        <label
                          htmlFor={`setting-input-${setting.key}`}
                          className="text-xs font-bold text-[var(--text-primary)] block"
                        >
                          {setting.label}
                        </label>
                        <span className="font-mono text-[10px] text-[var(--text-muted)] block">
                          {setting.key}
                        </span>
                        {setting.defaultValue !== undefined && (
                          <span className="text-[11px] text-[var(--text-muted)] block">
                            Default:{" "}
                            {setting.defaultValue === null
                              ? isRetentionGroup
                                ? "Keep"
                                : "Not set"
                              : Array.isArray(setting.defaultValue)
                              ? setting.defaultValue.join(", ")
                              : String(setting.defaultValue)}
                          </span>
                        )}
                      </div>

                      {/* Right Side: Input Control by Type */}
                      <div
                        className={
                          setting.type === "template" ? "w-full" : "md:col-span-2 space-y-1.5"
                        }
                      >
                        {/* 1. Template Editor */}
                        {setting.type === "template" && (
                          <TemplateEditor
                            value={typeof currentValue === "string" ? currentValue : ""}
                            onChange={(val) => handleFieldChange(setting.key, val)}
                            placeholders={setting.placeholders || []}
                            disabled={!canManage}
                            error={error}
                          />
                        )}

                        {/* 2. Integer List Editor */}
                        {setting.type === "int_list" && (
                          <IntegerListEditor
                            values={Array.isArray(currentValue) ? (currentValue as number[]) : []}
                            onChange={(vals) => handleFieldChange(setting.key, vals)}
                            maxItems={setting.maxItems || 3}
                            minItem={setting.minItem || 1}
                            maxItem={setting.maxItem || 168}
                            disabled={!canManage}
                            error={error}
                          />
                        )}

                        {/* 3. Boolean Switch */}
                        {setting.type === "bool" && (
                          <div className="flex items-center gap-3">
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                id={`setting-input-${setting.key}`}
                                type="checkbox"
                                checked={Boolean(currentValue)}
                                disabled={!canManage}
                                onChange={(e) => handleFieldChange(setting.key, e.target.checked)}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-[var(--surface-2)] peer-focus:outline-hidden peer-focus:ring-2 peer-focus:ring-teal-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600 border border-[var(--border)] peer-disabled:opacity-50"></div>
                            </label>
                            <span className="text-xs font-semibold text-[var(--text-secondary)]">
                              {currentValue ? "Enabled" : "Disabled"}
                            </span>
                          </div>
                        )}

                        {/* 4. Integer Input */}
                        {setting.type === "int" && (
                          <div className="space-y-1">
                            <div className="relative max-w-xs">
                              <input
                                id={`setting-input-${setting.key}`}
                                type="number"
                                min={setting.min}
                                max={setting.max}
                                value={
                                  typeof currentValue === "number"
                                    ? currentValue
                                    : ""
                                }
                                disabled={!canManage}
                                placeholder={isRetentionGroup ? "Keep" : "0"}
                                onChange={(e) => {
                                  const valStr = e.target.value.trim();
                                  if (valStr === "") {
                                    handleFieldChange(setting.key, setting.nullable ? null : setting.defaultValue);
                                  } else {
                                    handleFieldChange(setting.key, parseInt(valStr, 10));
                                  }
                                }}
                                className="w-full text-xs px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-1)] text-[var(--text-primary)] focus:outline-hidden focus:ring-2 focus:ring-teal-500 disabled:opacity-50 min-h-[44px]"
                              />
                              {isRetentionGroup && (currentValue === null || currentValue === undefined) && (
                                <span className="absolute right-3 top-3 text-xs font-semibold text-teal-700 dark:text-teal-400">
                                  Keep
                                </span>
                              )}
                            </div>
                            {setting.min !== undefined && setting.max !== undefined && (
                              <span className="text-[11px] text-[var(--text-muted)] block">
                                Allowed range: {setting.min} to {setting.max}
                                {isRetentionGroup && setting.nullable ? " (empty = Keep)" : ""}
                              </span>
                            )}
                          </div>
                        )}

                        {/* 5. Open Text Input */}
                        {setting.type === "text" && (
                          <div className="space-y-1">
                            <div className="relative max-w-md">
                              <input
                                id={`setting-input-${setting.key}`}
                                type="text"
                                value={typeof currentValue === "string" ? currentValue : ""}
                                disabled={!canManage}
                                placeholder={isEmailGroup ? "Not set" : "Empty"}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  handleFieldChange(setting.key, val === "" && setting.nullable ? null : val);
                                }}
                                className="w-full text-xs px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-1)] text-[var(--text-primary)] focus:outline-hidden focus:ring-2 focus:ring-teal-500 disabled:opacity-50 min-h-[44px]"
                              />
                              {isEmailGroup &&
                                (!currentValue ||
                                  (typeof currentValue === "string" && currentValue.trim() === "")) && (
                                  <span className="absolute right-3 top-3 text-xs font-semibold text-[var(--text-muted)] italic">
                                    Not set
                                  </span>
                                )}
                            </div>
                          </div>
                        )}

                        {/* 6. Enum List (File Types) */}
                        {setting.type === "enum_list" && (
                          <div className="flex flex-wrap gap-2">
                            {(setting.options || ["PDF", "DOCX", "DOC"]).map((opt) => {
                              const arr: string[] = Array.isArray(currentValue) ? currentValue : [];
                              const isChecked = arr.includes(opt);
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  disabled={!canManage}
                                  onClick={() => {
                                    if (isChecked) {
                                      handleFieldChange(
                                        setting.key,
                                        arr.filter((v) => v !== opt)
                                      );
                                    } else {
                                      handleFieldChange(setting.key, [...arr, opt]);
                                    }
                                  }}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer disabled:cursor-not-allowed ${
                                    isChecked
                                      ? "bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-500 shadow-xs"
                                      : "bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] opacity-60"
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Error under field */}
                        {error && (
                          <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 pt-1">
                            <AlertCircle className="size-3.5 shrink-0" />
                            <span>{error}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Note under the Email Group */}
                {group.key === "EMAIL" && (
                  <div className="pt-4 border-t border-[var(--border)] flex items-center gap-2 text-xs text-[var(--text-muted)] italic">
                    <Info className="size-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>Vendor email is off until a channel and a sender address are set.</span>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </main>

      {/* ─── Save Toolbar ────────────────────────────────────────────────── */}
      {canManage && (
        <SettingsSaveBar
          isDirty={isDirty}
          changedCount={diffs.length}
          changedKeys={diffs.map((d) => d.label)}
          isSaving={isSaving}
          onDiscard={handleDiscard}
          onSave={() => setReviewOpen(true)}
        />
      )}

      {/* ─── Review Dialog ───────────────────────────────────────────────── */}
      <SettingsReviewDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        changes={diffs}
        onConfirm={handleConfirmSave}
        isSaving={isSaving}
      />

      {/* ─── Audit History Dialog ────────────────────────────────────────── */}
      <SettingsHistoryDialog
        open={historyOpen}
        onOpenChange={setHistoryOpen}
      />
    </div>
  );
}
