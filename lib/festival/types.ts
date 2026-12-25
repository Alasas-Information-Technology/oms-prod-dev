export type FestivalMode = "on" | "calm" | "off";
export type FestivalMotion = "on" | "calm";
export type FestivalSurface = "app" | "login" | "vendor";

export interface ActiveFestival {
  code: string;
  greeting: string;
  motionAllowed: boolean;
  endsOn: string;
  primaryColor: string | null;
  onPrimary: string | null;
  primaryText: string | null;
}

export interface FestivalSlotProps {
  festival: ActiveFestival;
  motion: FestivalMotion;
  snowEnabled: boolean;
  userId?: string;
  firstName: string;
  cardDismissed: boolean;
  onDismissCard: () => void;
  burstTick: number;
  burstOrigin: { x: number; y: number } | null;
  flurryTick: number;
}

export interface FestivalThemeModule {
  Lights: React.ComponentType<FestivalSlotProps>;
  AvatarHat: React.ComponentType<FestivalSlotProps>;
  HomeSnow: React.ComponentType<FestivalSlotProps>;
  HomeCard: React.ComponentType<FestivalSlotProps>;
  LoginScene: React.ComponentType<FestivalSlotProps>;
  ApproveBurst: React.ComponentType<FestivalSlotProps>;
  hasSnow: boolean;
}

const MODE_KEY = "oms_festival_mode";
const SNOW_KEY = "oms_festival_snow";
const PREVIEW_KEY = "oms_festival_preview";

export function safeStorageGet(key: string): string | null {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

export function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof window !== "undefined") window.localStorage.setItem(key, value);
  } catch {
    // Blocked storage falls back to in-memory state.
  }
}

export function safeSessionGet(key: string): string | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

export function safeSessionSet(key: string, value: string): void {
  try {
    if (typeof window !== "undefined") window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore blocked sessionStorage.
  }
}

export function readStoredMode(): FestivalMode | null {
  const v = safeStorageGet(MODE_KEY);
  return v === "on" || v === "calm" || v === "off" ? v : null;
}

export function saveStoredMode(mode: FestivalMode): void {
  safeStorageSet(MODE_KEY, mode);
}

export function readStoredSnow(): boolean {
  const v = safeStorageGet(SNOW_KEY);
  return v === null ? true : v === "on";
}

export function saveStoredSnow(enabled: boolean): void {
  safeStorageSet(SNOW_KEY, enabled ? "on" : "off");
}

export function cardDismissKey(code: string, year: number): string {
  return `oms_festival_card_dismissed:${code.toUpperCase()}:${year}`;
}

export function isCardDismissed(code: string, year: number): boolean {
  return safeStorageGet(cardDismissKey(code, year)) === "1";
}

export function dismissCard(code: string, year: number): void {
  safeStorageSet(cardDismissKey(code, year), "1");
}

export function readPreviewCode(): string | null {
  return safeSessionGet(PREVIEW_KEY);
}

export function savePreviewCode(code: string): void {
  safeSessionSet(PREVIEW_KEY, code.toUpperCase());
}

export const APPROVE_BURST_EVENT = "oms:festival-approve-burst";

export function emitFestivalApproveBurst(origin?: { x: number; y: number }): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(APPROVE_BURST_EVENT, {
      detail: origin ?? { x: window.innerWidth / 2, y: window.innerHeight * 0.65 },
    }),
  );
}
