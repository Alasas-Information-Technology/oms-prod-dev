"use client";

import * as React from "react";
import enMessages from "@/messages/vendor/en.json";
import arMessages from "@/messages/vendor/ar.json";
import {
  getVendorMe,
  setVendorRequestLang,
  updateVendorPreferences,
} from "./api";
import type { VendorLang, VendorMeResponse } from "./types";

export type VendorMessageKey = keyof typeof enMessages;

const MESSAGES: Record<VendorLang, Record<string, string>> = {
  en: enMessages,
  ar: arMessages,
};

interface VendorPortalContextValue {
  me: VendorMeResponse | null;
  lang: VendorLang;
  loading: boolean;
  error: string | null;
  t: (key: VendorMessageKey, params?: Record<string, string | number>) => string;
  setLanguage: (lang: VendorLang) => Promise<void>;
  refreshMe: () => Promise<void>;
  setUnreadCount: (n: number) => void;
}

const VendorPortalContext = React.createContext<VendorPortalContextValue | null>(null);

function applyHtmlLangDir(lang: VendorLang) {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === "ar" ? "rtl" : "ltr";
  if (lang === "ar") {
    html.style.fontFamily =
      'var(--font-arabic), var(--font-ui), "Google Sans Flex", system-ui, sans-serif';
  } else {
    html.style.fontFamily = "";
  }
}

export function VendorPortalProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = React.useState<VendorMeResponse | null>(null);
  const [lang, setLangState] = React.useState<VendorLang>("en");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const langSeqRef = React.useRef(0);

  const loadMe = React.useCallback(async (fromEffect = false) => {
    const seq = langSeqRef.current;
    if (!fromEffect) {
      setLoading(true);
      setError(null);
    }
    try {
      const browserLang: VendorLang =
        typeof navigator !== "undefined" &&
        navigator.language?.toLowerCase().startsWith("ar")
          ? "ar"
          : "en";
      setVendorRequestLang(browserLang);
      const data = await getVendorMe(browserLang);
      if (seq === langSeqRef.current) {
        const resolvedLang: VendorLang = data.user.language ?? browserLang;
        setVendorRequestLang(resolvedLang);
        applyHtmlLangDir(resolvedLang);
        setLangState(resolvedLang);
      }
      setMe(data);
      setError(null);
    } catch {
      setError("Could not load supplier portal session.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    applyHtmlLangDir("en");
    void Promise.resolve().then(() => loadMe(true));
    return () => {
      if (typeof document !== "undefined") {
        document.documentElement.lang = "en";
        document.documentElement.dir = "ltr";
        document.documentElement.style.fontFamily = "";
      }
    };
  }, [loadMe]);

  const setLanguage = React.useCallback(async (next: VendorLang) => {
    langSeqRef.current += 1;
    setVendorRequestLang(next);
    applyHtmlLangDir(next);
    setLangState(next);
    try {
      const updated = await updateVendorPreferences({ language: next }, next);
      setMe(updated);
    } catch {
      // Keep UI responsive; preference save error is surfaced if needed
    }
  }, []);

  const setUnreadCount = React.useCallback((n: number) => {
    setMe((prev) => (prev ? { ...prev, unreadNotifications: Math.max(0, n) } : prev));
  }, []);

  const t = React.useCallback(
    (key: VendorMessageKey, params?: Record<string, string | number>) => {
      let text = MESSAGES[lang]?.[key] ?? MESSAGES.en[key] ?? key;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
        }
      }
      return text;
    },
    [lang],
  );

  const value = React.useMemo<VendorPortalContextValue>(
    () => ({
      me,
      lang,
      loading,
      error,
      t,
      setLanguage,
      refreshMe: loadMe,
      setUnreadCount,
    }),
    [me, lang, loading, error, t, setLanguage, loadMe, setUnreadCount],
  );

  return (
    <VendorPortalContext.Provider value={value}>
      {children}
    </VendorPortalContext.Provider>
  );
}

export function useVendorPortal() {
  const ctx = React.useContext(VendorPortalContext);
  if (!ctx) {
    throw new Error("useVendorPortal must be used inside VendorPortalProvider");
  }
  return ctx;
}
