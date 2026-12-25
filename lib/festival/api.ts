import api from "@/lib/api/axios";
import type { ActiveFestival, FestivalSurface } from "./types";

export async function fetchActiveFestival(
  surface: FestivalSurface,
  lang?: string,
): Promise<ActiveFestival | null> {
  const params = new URLSearchParams({ surface });
  if (lang) params.set("lang", lang);

  const response = await api.get(`/v1/public/festival/active?${params.toString()}`);
  const payload = response.data?.data ?? response.data;
  if (!payload || !payload.code) return null;

  return {
    code: String(payload.code).toUpperCase(),
    greeting: String(payload.greeting || ""),
    motionAllowed: Boolean(payload.motionAllowed),
    endsOn: String(payload.endsOn || ""),
    primaryColor: payload.primaryColor ? String(payload.primaryColor).toUpperCase() : null,
    onPrimary: payload.onPrimary ? String(payload.onPrimary).toUpperCase() : null,
    primaryText: payload.primaryText ? String(payload.primaryText).toUpperCase() : null,
  };
}
