"use client";

import * as React from "react";
import confetti from "canvas-confetti";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { safeStorageGet, safeStorageSet } from "@/lib/festival/types";
import { useFestival } from "./FestivalProvider";

const dubaiDayFmt = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Dubai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function getNewYearDialogYear(): number | null {
  const day = dubaiDayFmt.format(new Date());
  const md = day.slice(5);
  if (md === "01-01" || md === "01-02" || md === "01-03") {
    return Number(day.slice(0, 4));
  }
  return null;
}

function getDisplayName(user: ReturnType<typeof useAuth>["user"]): string {
  const full = user?.fullName?.trim();
  if (full && !full.includes("@")) return full;
  const uname = user?.username?.trim();
  if (uname) {
    const clean = uname.includes("@") ? uname.split("@")[0].split(/[._-]/)[0] : uname;
    if (clean) return clean.charAt(0).toUpperCase() + clean.slice(1);
  }
  return "there";
}

function fireMagicUiConfetti() {
  if (
    typeof window === "undefined" ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  const end = Date.now() + 2600;
  const colors = ["#B8862B", "#E0B040", "#FFF8DC", "#282C52"];

  (function frame() {
    confetti({
      particleCount: 3,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.65 },
      colors,
      zIndex: 60,
    });
    confetti({
      particleCount: 3,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.65 },
      colors,
      zIndex: 60,
    });
    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  })();

  confetti({
    particleCount: 70,
    spread: 85,
    origin: { x: 0.5, y: 0.45 },
    colors,
    zIndex: 60,
  });
}

/**
 * Shows a once-a-year "Happy New Year" dialog on a user's first visit during Jan 1–3
 * (Asia/Dubai time). Closing the dialog triggers Magic UI canvas-confetti side cannons.
 */
export function NewYearWelcomeDialog() {
  const { user } = useAuth();
  const { festival, mode } = useFestival();
  const [open, setOpen] = React.useState(false);
  const [testTriggered, setTestTriggered] = React.useState(false);

  const naturalYear = getNewYearDialogYear();
  const year = naturalYear ?? (testTriggered ? new Date().getFullYear() + 1 : null);
  const userId = user?.userId || user?.username || "";
  const storageKey = year && userId ? `oms_new_year_dialog_seen:${userId}:${year}` : "";
  const eligible =
    Boolean(storageKey) &&
    mode !== "off" &&
    (!festival || festival.code === "NEW_YEAR");

  React.useEffect(() => {
    const onTrigger = () => {
      const targetYear = getNewYearDialogYear() ?? new Date().getFullYear() + 1;
      if (userId) {
        safeStorageSet(`oms_new_year_dialog_seen:${userId}:${targetYear}`, "");
      }
      setTestTriggered(true);
      setOpen(true);
    };
    window.addEventListener("oms:test-jan1-new-year", onTrigger);
    return () => window.removeEventListener("oms:test-jan1-new-year", onTrigger);
  }, [userId]);

  React.useEffect(() => {
    if (!naturalYear || !eligible || !storageKey) return;
    if (safeStorageGet(storageKey) === "1") return;
    const id = window.setTimeout(() => setOpen(true), 250);
    return () => window.clearTimeout(id);
  }, [naturalYear, eligible, storageKey]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && open) {
      setOpen(false);
      if (storageKey) safeStorageSet(storageKey, "1");
      if (mode === "on") {
        fireMagicUiConfetti();
        // Trigger the existing New Year fireworks show alongside confetti
        window.dispatchEvent(new CustomEvent("oms:festival-midnight"));
      }
    } else {
      setOpen(nextOpen);
    }
  };

  if (!year) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md print:hidden">
        <DialogHeader className="items-center text-center sm:text-center">
          <img
            src="/images/illustrations/new-year/party-hat.svg"
            alt=""
            aria-hidden="true"
            className="mb-2 size-12"
          />
          <DialogTitle className="font-display text-2xl font-bold">
            Happy New Year, {getDisplayName(user)}!
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Welcome to {year}. Wishing you a wonderful year ahead.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-center">
          <Button type="button" onClick={() => handleOpenChange(false)}>
            Let&apos;s celebrate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
