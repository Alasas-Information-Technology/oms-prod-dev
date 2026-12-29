import api from "@/lib/api/axios";
import type { ActiveFestival, FestivalSurface } from "./types";

export interface ActiveFestivalResult {
  festival: ActiveFestival | null;
  /** False when the platform-level `festivals.enabled` switch is turned off. */
  platformEnabled: boolean;
}

export async function fetchActiveFestivalState(
  surface: FestivalSurface,
  lang?: string,
): Promise<ActiveFestivalResult> {
  const params = new URLSearchParams({ surface });
  if (lang) params.set("lang", lang);

  const response = await api.get(`/v1/public/festival/active?${params.toString()}`);
  const payload = response.data?.data ?? response.data;
  const platformEnabled = payload?.enabled !== false;
  if (!payload || !payload.code || !platformEnabled) {
    return { festival: null, platformEnabled };
  }

  return {
    platformEnabled: true,
    festival: {
      code: String(payload.code).toUpperCase(),
      greeting: String(payload.greeting || ""),
      motionAllowed: Boolean(payload.motionAllowed),
      endsOn: String(payload.endsOn || ""),
      primaryColor: payload.primaryColor ? String(payload.primaryColor).toUpperCase() : null,
      onPrimary: payload.onPrimary ? String(payload.onPrimary).toUpperCase() : null,
      primaryText: payload.primaryText ? String(payload.primaryText).toUpperCase() : null,
    },
  };
}

export async function fetchActiveFestival(
  surface: FestivalSurface,
  lang?: string,
): Promise<ActiveFestival | null> {
  const res = await fetchActiveFestivalState(surface, lang);
  return res.festival;
}
