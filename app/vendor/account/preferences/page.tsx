"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { updateVendorPreferences } from "@/lib/vendor-portal/api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import { cn } from "@/lib/utils";

export default function VendorPreferencesPage() {
  const { me, lang, loading, t, setLanguage, refreshMe } = useVendorPortal();
  const [emailOverride, setEmailOverride] = React.useState<boolean | null>(null);
  const [saving, setSaving] = React.useState(false);

  const emailNotifications = emailOverride ?? me?.user.emailNotifications ?? true;

  const handleToggleEmail = async (checked: boolean) => {
    setEmailOverride(checked);
    setSaving(true);
    try {
      await updateVendorPreferences({ emailNotifications: checked }, lang);
      await refreshMe();
      setEmailOverride(null);
      toast.success(t("common.save"));
    } catch {
      setEmailOverride(null);
      toast.error("Could not update preferences. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 lg:max-w-3xl">
      <div className="flex items-center gap-2">
        <Link
          href="/vendor"
          aria-label={t("nav.home")}
          className="size-10 rounded-md flex items-center justify-center text-[var(--secondary)] hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft className="size-5 rtl:rotate-180" />
        </Link>
        <h1 className="text-[22px] font-bold text-[var(--text-primary)]">
          {t("account.preferences")}
        </h1>
      </div>

      {loading && !me ? (
        <Skeleton className="h-44 w-full rounded-[12px]" />
      ) : (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-6">
          <div className="space-y-2">
            <span className="text-sm font-semibold text-[var(--text-primary)] block">
              {t("account.language")}
            </span>
            <div className="grid grid-cols-2 gap-2 max-w-xs">
              <Button
                type="button"
                variant={lang === "en" ? "default" : "outline"}
                onClick={() => void setLanguage("en")}
                className={cn(
                  "min-h-[44px] font-semibold",
                  lang === "en"
                    ? "bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)]"
                    : "border-[var(--field-border)] text-[var(--text-primary)]",
                )}
              >
                English
              </Button>
              <Button
                type="button"
                variant={lang === "ar" ? "default" : "outline"}
                onClick={() => void setLanguage("ar")}
                className={cn(
                  "min-h-[44px] font-semibold",
                  lang === "ar"
                    ? "bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)]"
                    : "border-[var(--field-border)] text-[var(--text-primary)]",
                )}
              >
                العربية
              </Button>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between gap-4">
            <Label
              htmlFor="email-notif-switch"
              className="text-base text-[var(--text-primary)] cursor-pointer leading-snug"
            >
              {t("prefs.email")}
            </Label>
            <Switch
              id="email-notif-switch"
              checked={emailNotifications}
              disabled={saving}
              onCheckedChange={(v) => void handleToggleEmail(v)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
