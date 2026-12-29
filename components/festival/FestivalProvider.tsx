"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import { fetchActiveFestivalState } from "@/lib/festival/api";
import {
  APPROVE_BURST_EVENT,
  dismissCard as persistDismissCard,
  isCardDismissed,
  readPreviewCode,
  readStoredMode,
  readStoredSnow,
  savePreviewCode,
  saveStoredMode,
  saveStoredSnow,
  type ActiveFestival,
  type FestivalMode,
  type FestivalMotion,
  type FestivalSlotProps,
  type FestivalThemeModule,
} from "@/lib/festival/types";

const FESTIVALS_OFF = process.env.NEXT_PUBLIC_FESTIVALS === "off";

type SlotName =
  | "lights"
  | "avatar-hat"
  | "home-snow"
  | "home-card"
  | "login-scene";

interface FestivalContextValue {
  enabled: boolean;
  platformEnabled: boolean;
  festival: ActiveFestival | null;
  mode: FestivalMode;
  effectiveMotion: FestivalMotion;
  snowEnabled: boolean;
  hasSnow: boolean;
  setMode: (mode: FestivalMode) => void;
  toggleSnow: () => void;
  themeModule: FestivalThemeModule | null;
  slotProps: FestivalSlotProps | null;
}

const FestivalContext = React.createContext<FestivalContextValue>({
  enabled: false,
  platformEnabled: true,
  festival: null,
  mode: "off",
  effectiveMotion: "calm",
  snowEnabled: false,
  hasSnow: false,
  setMode: () => { },
  toggleSnow: () => { },
  themeModule: null,
  slotProps: null,
});

export function useFestival() {
  return React.useContext(FestivalContext);
}

function getSystemReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function clearHtmlFestivalAttrs(): void {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  el.removeAttribute("data-festival");
  el.removeAttribute("data-festival-motion");
  el.removeAttribute("data-festival-has-primary");
  el.style.removeProperty("--fest-primary");
  el.style.removeProperty("--fest-on-primary");
  el.style.removeProperty("--fest-primary-text");
}

function getFirstName(user: ReturnType<typeof useAuth>["user"]): string {
  const full = user?.fullName?.trim();
  if (full) return full.split(/\s+/)[0];
  const uname = user?.username?.trim();
  if (uname) {
    const raw = uname.includes("@") ? uname.split("@")[0].split(/[._-]/)[0] : uname;
    if (raw) return raw.charAt(0).toUpperCase() + raw.slice(1);
  }
  return "there";
}

const THEME_LOADERS: Record<string, () => Promise<{ default: FestivalThemeModule }>> = {
  NEW_YEAR: () => import("./themes/new-year"),
  CHRISTMAS: () => import("./themes/christmas"),
};

// Fallback preview payload used only when an admin previews a festival
// and the API returns no active festival for today's date.
const PREVIEW_DEFAULTS: Record<string, ActiveFestival> = {
  NEW_YEAR: {
    code: "NEW_YEAR",
    greeting: "Happy New Year",
    motionAllowed: true,
    endsOn: `${new Date().getFullYear() + 1}-01-03`,
    primaryColor: "#B8862B",
    onPrimary: "#2E220B",
    primaryText: "#815E1E",
  },
  CHRISTMAS: {
    code: "CHRISTMAS",
    greeting: "Season's greetings",
    motionAllowed: true,
    endsOn: `${new Date().getFullYear()}-12-30`,
    primaryColor: "#E95E5E",
    onPrimary: "#FFFFFF",
    primaryText: "#A34242",
  },
};

export function FestivalProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const isVendorPage = pathname === "/vendor" || pathname?.startsWith("/vendor/");
  const isLoginPage = pathname === "/login";

  const [reducedMotion, setReducedMotion] = React.useState(getSystemReducedMotion);
  const [mode, setModeState] = React.useState<FestivalMode>(() => readStoredMode() ?? (reducedMotion ? "calm" : "on"));
  const [snowEnabled, setSnowEnabled] = React.useState(readStoredSnow);
  const [platformEnabled, setPlatformEnabled] = React.useState(true);
  const [activeFestival, setActiveFestival] = React.useState<ActiveFestival | null>(null);
  const festival = isVendorPage || FESTIVALS_OFF || !platformEnabled ? null : activeFestival;
  const [loaded, setLoaded] = React.useState<{ code: string; theme: FestivalThemeModule } | null>(null);
  const themeModule = loaded && loaded.code === festival?.code && mode !== "off" ? loaded.theme : null;
  const [cardDismissed, setCardDismissed] = React.useState(false);
  const setFestival = React.useCallback((next: ActiveFestival | null) => {
    setActiveFestival(next);
    setCardDismissed(Boolean(next && isCardDismissed(next.code, new Date().getFullYear())));
  }, []);
  const [burstTick, setBurstTick] = React.useState(0);
  const [burstOrigin, setBurstOrigin] = React.useState<{ x: number; y: number } | null>(null);
  const [flurryTick, setFlurryTick] = React.useState(0);

  const fetchedRef = React.useRef<string | null>(null);

  // Continue respecting system motion changes while this tab is open.
  React.useEffect(() => {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener?.("change", onChange);
      return () => mq.removeEventListener?.("change", onChange);
    }
  }, []);

  const canManage = userHasPermission(user?.permissions, "FESTIVAL_THEME_MANAGE");

  // Fetch active festival once per surface load (never on vendor pages or when off).
  React.useEffect(() => {
    if (FESTIVALS_OFF || isVendorPage) {
      clearHtmlFestivalAttrs();
      return;
    }

    const surface = isLoginPage ? "login" : "app";
    let previewCode: string | null = null;
    if (typeof window !== "undefined") {
      const qp = new URLSearchParams(window.location.search).get("festival");
      if (qp && canManage) {
        previewCode = qp.trim().toUpperCase();
        savePreviewCode(previewCode);
      } else if (canManage) {
        previewCode = readPreviewCode();
      }
    }

    const fetchKey = `${surface}:${previewCode ?? "live"}`;
    if (fetchedRef.current === fetchKey) return;
    fetchedRef.current = fetchKey;

    let cancelled = false;
    fetchActiveFestivalState(surface)
      .then(({ festival: active, platformEnabled: isEnabled }) => {
        if (cancelled) return;
        setPlatformEnabled(isEnabled);
        if (!isEnabled) {
          setFestival(null);
          clearHtmlFestivalAttrs();
          return;
        }
        if (previewCode && canManage && THEME_LOADERS[previewCode]) {
          if (active && active.code === previewCode) {
            setFestival(active);
          } else {
            setFestival(PREVIEW_DEFAULTS[previewCode] ?? null);
          }
          return;
        }
        setFestival(active);
      })
      .catch(() => {
        if (cancelled) return;
        if (previewCode && canManage && PREVIEW_DEFAULTS[previewCode]) {
          setFestival(PREVIEW_DEFAULTS[previewCode]);
        } else {
          setFestival(null);
        }
      });

    return () => {
      cancelled = true;
      fetchedRef.current = null;
    };
  }, [isVendorPage, isLoginPage, canManage, setFestival]);

  // Dynamically import the active theme module only when active & mode !== "off".
  React.useEffect(() => {
    if (!festival || mode === "off" || themeModule) return;
    const loader = THEME_LOADERS[festival.code];
    if (!loader) return;
    let cancelled = false;
    loader()
      .then((mod) => {
        if (!cancelled) setLoaded({ code: festival.code, theme: mod.default });
      })
      .catch(() => {
        if (!cancelled) setLoaded(null);
      });
    return () => {
      cancelled = true;
    };
  }, [festival, mode, themeModule]);

  const effectiveMotion: FestivalMotion =
    !festival || mode === "calm" || !festival.motionAllowed || reducedMotion
      ? "calm"
      : "on";

  // Apply/clear data-festival attributes and FT-10 CSS vars on <html>.
  React.useEffect(() => {
    if (FESTIVALS_OFF || isVendorPage || !festival || mode === "off") {
      clearHtmlFestivalAttrs();
      return;
    }
    const el = document.documentElement;
    el.setAttribute("data-festival", festival.code.toLowerCase());
    el.setAttribute("data-festival-motion", effectiveMotion);

    if (festival.primaryColor && festival.onPrimary && festival.primaryText) {
      el.setAttribute("data-festival-has-primary", "true");
      el.style.setProperty("--fest-primary", festival.primaryColor);
      el.style.setProperty("--fest-on-primary", festival.onPrimary);
      el.style.setProperty("--fest-primary-text", festival.primaryText);
    } else {
      el.removeAttribute("data-festival-has-primary");
      el.style.removeProperty("--fest-primary");
      el.style.removeProperty("--fest-on-primary");
      el.style.removeProperty("--fest-primary-text");
    }

    return () => {
      clearHtmlFestivalAttrs();
    };
  }, [festival, mode, effectiveMotion, isVendorPage]);

  // Listen for approve success burst events.
  React.useEffect(() => {
    if (FESTIVALS_OFF || isVendorPage || !festival || mode !== "on" || effectiveMotion !== "on") {
      return;
    }
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{ x?: number; y?: number }>).detail;
      setBurstOrigin({
        x: detail?.x ?? window.innerWidth / 2,
        y: detail?.y ?? window.innerHeight * 0.65,
      });
      setBurstTick((t) => t + 1);
    };
    window.addEventListener(APPROVE_BURST_EVENT, handler);
    return () => window.removeEventListener(APPROVE_BURST_EVENT, handler);
  }, [festival, mode, effectiveMotion, isVendorPage]);

  // "snow" easter egg (ignored when typing in form fields).
  React.useEffect(() => {
    if (festival?.code !== "CHRISTMAS" || mode !== "on" || effectiveMotion !== "on") {
      return;
    }
    let buffer = "";
    const onKeyDown = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable
        ) {
          return;
        }
      }
      if (ev.key.length !== 1 || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      buffer = (buffer + ev.key.toLowerCase()).slice(-4);
      if (buffer === "snow") {
        buffer = "";
        setFlurryTick((t) => t + 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [festival, mode, effectiveMotion, isVendorPage]);

  const setMode = React.useCallback((next: FestivalMode) => {
    setModeState(next);
    saveStoredMode(next);
  }, []);

  const toggleSnow = React.useCallback(() => {
    setSnowEnabled((prev) => {
      const next = !prev;
      saveStoredSnow(next);
      return next;
    });
  }, []);

  const handleDismissCard = React.useCallback(() => {
    if (!festival) return;
    persistDismissCard(festival.code, new Date().getFullYear());
    setCardDismissed(true);
  }, [festival]);

  const slotProps: FestivalSlotProps | null = React.useMemo(() => {
    if (!festival || mode === "off" || isVendorPage || FESTIVALS_OFF) return null;
    return {
      festival,
      motion: effectiveMotion,
      snowEnabled,
      userId: user?.userId,
      firstName: getFirstName(user),
      cardDismissed,
      onDismissCard: handleDismissCard,
      burstTick,
      burstOrigin,
      flurryTick,
    };
  }, [
    festival,
    mode,
    isVendorPage,
    effectiveMotion,
    snowEnabled,
    user,
    cardDismissed,
    handleDismissCard,
    burstTick,
    burstOrigin,
    flurryTick,
  ]);

  const value = React.useMemo<FestivalContextValue>(
    () => ({
      enabled: !FESTIVALS_OFF && !isVendorPage && platformEnabled,
      platformEnabled: !FESTIVALS_OFF && platformEnabled,
      festival: isVendorPage ? null : festival,
      mode,
      effectiveMotion,
      snowEnabled,
      hasSnow: Boolean(themeModule?.hasSnow && mode === "on" && effectiveMotion === "on"),
      setMode,
      toggleSnow,
      themeModule: mode === "off" || isVendorPage ? null : themeModule,
      slotProps,
    }),
    [
      isVendorPage,
      platformEnabled,
      festival,
      mode,
      effectiveMotion,
      snowEnabled,
      themeModule,
      setMode,
      toggleSnow,
      slotProps,
    ],
  );

  const Burst = value.themeModule?.ApproveBurst;

  return (
    <FestivalContext.Provider value={value}>
      {children}
      {Burst && value.slotProps && value.effectiveMotion === "on" && (
        <Burst {...value.slotProps} />
      )}
    </FestivalContext.Provider>
  );
}

export function FestivalSlot({ name }: { name: SlotName }) {
  const { themeModule, slotProps } = useFestival();
  if (!themeModule || !slotProps) return null;

  switch (name) {
    case "lights":
      return <themeModule.Lights {...slotProps} />;
    case "avatar-hat":
      return <themeModule.AvatarHat {...slotProps} />;
    case "home-snow":
      return <themeModule.HomeSnow {...slotProps} />;
    case "home-card":
      return <themeModule.HomeCard {...slotProps} />;
    case "login-scene":
      return <themeModule.LoginScene {...slotProps} />;
    default:
      return null;
  }
}
