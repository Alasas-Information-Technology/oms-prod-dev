import type { FullConfig } from "@playwright/test";
import { sessions } from "./module-tabs.setup";

export default async function setup(config: FullConfig) {
  const origin = process.env.BACKEND_BASE_URL;
  if (!origin) return;
  const health = await fetch(`${origin}/api/v1/health`, { signal: AbortSignal.timeout(4000) }).catch(() => null);
  if (!health?.ok) return;
  return sessions(config, { ADMIN: ["/app/settings"], HR: ["/app/settings"] });
}
