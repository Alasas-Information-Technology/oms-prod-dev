import type { Definition, Preview } from "./types";

export interface StoredRoutePreview {
  target: "draft" | number;
  definitionKey: string;
  result: Preview;
}

export function previewDefinitionKey(definition: Definition) {
  return JSON.stringify(definition, (_, value: unknown) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return value;
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
  });
}

const key = (processId: string) => `approval-config:last-preview:${processId}`;

export function readRoutePreview(processId: string): StoredRoutePreview | null {
  try {
    const raw = sessionStorage.getItem(key(processId));
    const stored = raw ? JSON.parse(raw) as StoredRoutePreview | null : null;
    return stored && typeof stored.definitionKey === "string" && Array.isArray(stored.result?.steps) ? stored : null;
  } catch {
    return null;
  }
}

export function writeRoutePreview(processId: string, preview: StoredRoutePreview) {
  try {
    sessionStorage.setItem(key(processId), JSON.stringify(preview));
  } catch {
    // Preview remains available in the editor when session storage is unavailable.
  }
}

export function invalidateRoutePreview(processId: string) {
  const stored = readRoutePreview(processId);
  if (stored?.target === "draft") writeRoutePreview(processId, { ...stored, definitionKey: "" });
}
