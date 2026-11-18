export type RouteScreen = "analysing" | "advice" | "unavailable" | "error";

export function isAnalysing(s: RouteScreen): s is "analysing" {
  return s === "analysing";
}

export function assertNeverScreen(s: RouteScreen): never {
  throw new Error(`Unexpected screen: ${s}`);
}
