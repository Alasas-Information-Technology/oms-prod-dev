import type { APIRequestContext, BrowserContext } from "@playwright/test";

export interface ScoringFixture {
  id: string;
  familyId: string;
  familyCode: string;
  profileId: string;
  profileName: string;
  secondProfileName: string;
  draftId: string;
  requestId: string;
  approvalHref: string;
}

export async function openScoringFixture(request: APIRequestContext) {
  const origin = (process.env.E2E_API_BASE_URL ?? process.env.BACKEND_BASE_URL ?? "http://127.0.0.1:4000")
    .replace(/\/$/, "").replace(/\/api\/v1$/, "");
  const { E2E_ADMIN_USER, E2E_ADMIN_PASSWORD, E2E_R7_FIXTURE_PATH } = process.env;
  if (!E2E_ADMIN_USER || !E2E_ADMIN_PASSWORD) throw new Error("Missing E2E admin credentials.");
  if (!E2E_R7_FIXTURE_PATH?.startsWith("/") || E2E_R7_FIXTURE_PATH.startsWith("//")) {
    throw new Error("An API route for provisioning and deleting isolated Revision 7 fixtures is required.");
  }

  const login = await request.post(`${origin}/api/v1/auth/login`, {
    data: { username: E2E_ADMIN_USER, password: E2E_ADMIN_PASSWORD },
  });
  if (!login.ok()) throw new Error(`API sign-in failed (HTTP ${login.status()}).`);
  const { data } = await login.json();
  const token: string = data.accessToken;
  if (!token) throw new Error("Authentication returned no access token.");
  const headers = { Authorization: `Bearer ${token}` };
  const url = origin + E2E_R7_FIXTURE_PATH;
  const created = await request.post(url, { headers, data: { prefix: "ZZ_E2E_R7" } });
  if (!created.ok()) throw new Error(`Fixture setup failed (HTTP ${created.status()}).`);
  const body = await created.json();
  const fixture: ScoringFixture = body.data ?? body;
  const cleanup = async () => {
    const deleted = await request.delete(`${url}/${encodeURIComponent(fixture.id)}`, { headers });
    if (!deleted.ok()) throw new Error(`Fixture cleanup failed (HTTP ${deleted.status()}).`);
  };
  if (!fixture.id || ![fixture.familyCode, fixture.profileName, fixture.secondProfileName].every((value) => value?.startsWith("ZZ_E2E_R7"))) {
    throw new Error("Fixture provisioner did not return isolated ZZ_E2E_R7 records.");
  }
  if (!fixture.approvalHref?.startsWith("/app/")) {
    await cleanup();
    throw new Error("The fixture needs an internal approval link.");
  }
  return {
    fixture,
    cleanup,
    signIn: (context: BrowserContext, baseURL: string) =>
      context.addCookies([{ name: "oms_access_token", value: token, url: baseURL }]),
  };
}
