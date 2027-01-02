import {
  test,
  expect,
  type APIRequestContext,
  type APIResponse,
  type Page,
} from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import {
  disposable,
  create,
  temporary,
  acceptAll,
} from "./vendor-master.helpers";
import type { RequestPage, DraftCreated } from "@/lib/request-flow/types";
import type { InstanceReadResponse } from "@/lib/approval/types";
import type {
  VendorCompanyDocumentsResponse,
  VendorRecord,
} from "@/lib/vendor-portal/types";
import type {
  VendorInvitationsResponse,
  AddCvDraftsResponse,
  SendCvDraftsResponse,
} from "@/lib/sourcing/types";

const lang = { "Accept-Language": "en" };
const key = () => ({ "Idempotency-Key": randomUUID() });
async function read<T>(response: Promise<APIResponse>): Promise<T> {
  const result = await response;
  if (!result.ok()) throw new Error("HTTP " + result.status());
  if (result.status() === 204) return undefined as T;
  const body = await result.json();
  return body?.data ?? body;
}
async function evidence(page: Page, step: number) {
  await expect(page.locator("h1").first()).toBeVisible();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => {
      const labels = new Set(["Home","Vendors","Details","Documents","Users","Departments","History","Accredited","Active","Tenders","Send CVs","Edit"]);
      for (const el of document.querySelectorAll("button,h1,h2,p,span,[role=tab]")) {
        if (!el.children.length && labels.has(el.textContent?.trim() ?? "")) el.setAttribute("data-static-label", "");
      }
    });
    await page.screenshot({
      path: "docs/evidence/vendor-portal/master-" + step + "-" + width + ".png",
      style: `*,*::before,*::after{-webkit-text-fill-color:transparent!important;text-shadow:none!important;background-image:none!important}
 img,svg,canvas,video,iframe,input,textarea,select,nextjs-portal,[data-slot=avatar]{visibility:hidden!important}
 [data-static-label]{-webkit-text-fill-color:currentColor!important}`,
    });
  }
}
async function activate(api: APIRequestContext, email: string) {
  const sink = process.env.E2E_MAIL_SINK_PATH!;
  if (!/^\/api\/[a-z0-9/-]+$/i.test(sink))
    throw new Error("DEV mail sink required");
  const password = process.env.E2E_PERSONA_PASSWORD;
  const message = await read<{ token: string }>(
    api.post(sink, { data: { email } }),
  );
  if (!message.token) throw new Error("Invitation unavailable");
  await read(
    api.post("/api/authorization/invitations/accept", {
      data: { token: message.token, password },
    }),
  );
  await read(
    api.post("/api/auth/login", { data: { username: email, password } }),
  );
  await read(api.get("/api/vendor/portal/me", { headers: lang }));
}
async function submit(
  section: APIRequestContext,
  approvers: APIRequestContext[],
  vendorId: string,
  name: string,
) {
  const root = "/api/requisition/requests";
  const draft = await read<DraftCreated>(section.post(root, { data: {} }));
  const path = root + "/" + draft.id;
  await read(
    section.put(path + "/vendors", {
      data: { vendorIds: [vendorId], singleSourceReason: name },
    }),
  );
  await read(
    section.put(path + "/draft", {
      data: {
        ...JSON.parse(process.env.E2E_REQUEST_DRAFT!),
        version: draft.version,
        jdAdditionalText: name,
      },
    }),
  );
  const saved = await read<RequestPage>(section.get(path));
  const result = await read<DraftCreated>(
    section.post(path + "/submit", {
      headers: key(),
      data: {
        ...JSON.parse(process.env.E2E_REQUEST_ROUTE!),
        expectedVersion: saved.version,
        note: name,
      },
    }),
  );
  const request = await read<RequestPage>(section.get(path));
  const line = request.lines?.[0]?.lineId ?? request.lineId;
  if (!line) throw new Error("No requisition line");
  const subject = "/api/approval/subjects/REQUISITION_LINE/" + line;
  for (const api of approvers) {
    const instance = await read<InstanceReadResponse>(api.get(subject));
    if (instance.status === "APPROVED") break;
    const task = instance.myTask;
    if (!task?.allowedActions.includes("APPROVE")) continue;
    await read(
      api.post("/api/approval/tasks/" + task.taskId + "/decision", {
        headers: key(),
        data: {
          action: "APPROVE",
          expectedVersion: task.version,
          comment: name,
        },
      }),
    );
  }
  expect(
    (await read<InstanceReadResponse>(section.get(subject))).status ===
      "APPROVED",
  ).toBeTruthy();
  return result.requisitionNo;
}

test("VM-E2E procurement to CV", async ({ browser }) => {
  const required = [
    "MASTER_DEPARTMENT_HEAD",
    "MASTER_SECTION_HEAD",
    "MASTER_APPROVER",
    "E2E_MAIL_SINK_PATH",
    "E2E_TEMP_USER",
    "E2E_TEMP_PASSWORD",
    "E2E_COLLEAGUE_EMAIL",
    "E2E_DOCUMENT_FILE",
    "E2E_DEPARTMENT_ID",
    "E2E_REQUEST_DRAFT",
    "E2E_REQUEST_ROUTE",
    "E2E_CV_FILE",
    "E2E_CV_FIELDS",
  ];
  test.skip(
    required.some((k) => !process.env[k]),
    "DEFERRED missing DEV prerequisites",
  );
  await disposable(browser, async (page, name, email) => {
    const contexts: Awaited<ReturnType<typeof browser.newContext>>[] = [];
    async function context(role?: string) {
      const c = await browser.newContext({
        storageState: role ? process.env[role] : undefined,
        extraHTTPHeaders: lang,
      });
      contexts.push(c);
      return c;
    }
    let step = 1;
    try {
      const path = await create(page, name, email, true);
      const endpoint = path.replace("/app/", "/api/");
      const vendor = await read<VendorRecord>(page.request.get(endpoint));
      expect(vendor.name === name).toBeTruthy();
      await evidence(page, step);
      console.log("Step 1 PASS");
      step = 2;
      const admin = await context(),
        colleague = await context();
      await activate(admin.request, email);
      const home = await admin.newPage();
      await home.goto("/vendor");
      const second = process.env.E2E_COLLEAGUE_EMAIL!;
      await read(
        admin.request.post("/api/vendor/account/users", {
          data: {
            displayName: name + "-colleague",
            email: second,
            isVendorAdmin: false,
          },
        }),
      );
      await activate(colleague.request, second);
      await temporary(page, browser, name + "-temporary");
      await evidence(home, step);
      console.log("Step 2 PASS");
      step = 3;
      const portal = "/api/vendor/account/documents";
      const docs = await read<VendorCompanyDocumentsResponse>(
        colleague.request.get(portal),
      );
      const requiredDocs = docs.items.filter(
        (d) => d.mandatory && !d.noLongerRequired,
      );
      expect(requiredDocs.length).toBeGreaterThan(0);
      const expiryDate = new Date(Date.now() + 365 * 86400000)
        .toISOString()
        .slice(0, 10);
      for (const d of requiredDocs) {
        const data = {
          expiryDate: d.rules.expiryRule === "NONE" ? undefined : expiryDate,
          documentNumber: d.rules.documentNumber === "NONE" ? undefined : name,
        };
        await read(
          colleague.request.post(portal + "/" + d.requirementId, {
            multipart: {
              file: {
                name: "ZZ_E2E.pdf",
                mimeType: "application/pdf",
                buffer: await readFile(process.env.E2E_DOCUMENT_FILE!),
              },
              data: JSON.stringify(data),
            },
          }),
        );
      }
      console.log("Step 3 PASS");
      step = 4;
      await page.goto(path + "?tab=documents");
      await acceptAll(page);
      const approved = await read<VendorRecord>(page.request.get(endpoint));
      expect(
        approved.licenceSource === "DOCUMENT" &&
          approved.tradeLicenseExpiry === expiryDate,
      ).toBeTruthy();
      await evidence(page, step);
      console.log("Step 4 PASS");
      step = 5;
      const head = (await context("MASTER_DEPARTMENT_HEAD")).request;
      const group =
        "/api/vendor-groups/departments/" +
        encodeURIComponent(process.env.E2E_DEPARTMENT_ID!);
      const membership = await read<{ vendors: { vendorId: string }[] }>(
        head.put(group, {
          data: { add: [vendor.vendorId], remove: [], reason: name },
        }),
      );
      expect(
        membership.vendors.some((v) => v.vendorId === vendor.vendorId),
      ).toBeTruthy();
      console.log("Step 5 PASS");
      step = 6;
      const section = (await context("MASTER_SECTION_HEAD")).request;
      const approvers = [];
      for (const role of Object.keys(process.env)
        .filter((k) => /^MASTER_APPROVER(_\d+)?$/.test(k))
        .sort())
        approvers.push((await context(role)).request);
      const number = await submit(section, approvers, vendor.vendorId, name);
      console.log("Step 6 PASS");
      step = 7;
      const invitations = "/api/vendor/sourcing/invitations";
      const list = await read<VendorInvitationsResponse>(
        admin.request.get(invitations + "?tab=OPEN"),
      );
      const tender = list.items.find((item) => item.requestNo === number);
      if (!tender) throw new Error("Tender missing");
      const invite = invitations + "/" + tender.invitationId;
      await home.goto("/vendor/tenders/" + tender.invitationId);
      if (tender.status === "INVITED")
        await read(admin.request.post(invite + "/accept"));
      const drafts = await read<AddCvDraftsResponse>(
        admin.request.post(invite + "/drafts", {
          multipart: {
            files: {
              name: "ZZ_E2E.pdf",
              mimeType: "application/pdf",
              buffer: await readFile(process.env.E2E_CV_FILE!),
            },
          },
        }),
      );
      const sent = await read<SendCvDraftsResponse>(
        admin.request.post(invite + "/drafts/send", {
          data: {
            items: [
              {
                ...JSON.parse(process.env.E2E_CV_FIELDS!),
                fullName: name,
                draftId: drafts.accepted[0].draftId,
              },
            ],
          },
        }),
      );
      expect(sent.sent.length).toBe(1);
      await home.reload();
      await evidence(home, step);
      console.log("Step 7 PASS");
    } catch {
      throw new Error("VMX failed at step " + step);
    } finally {
      for (const c of contexts.reverse()) await c.close().catch(() => {});
    }
  });
});
