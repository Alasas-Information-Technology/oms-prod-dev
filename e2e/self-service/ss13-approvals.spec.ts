
import {
  expect,
  test,
} from "@playwright/test";

import {
  randomUUID,
} from "node:crypto";

import {
  getApplicationContext,
  loginViaApi,
  saveEvidence,
} from "./support";

interface ApprovalTask {
  taskId: string;
  instanceId: string;
  requester?: {
    id?: string;
  };
  allowedActions: string[];
}

async function pendingTasks(
  context: Parameters<
    typeof loginViaApi
  >[0],
): Promise<ApprovalTask[]> {
  const response =
    await context.request.get(
      "/api/approval/inbox?view=pending&pageSize=20",
    );

  expect(
    response.status(),
  ).toBe(200);

  const raw: unknown =
    await response.json();

  if (
    !raw ||
    typeof raw !== "object"
  ) {
    throw new Error(
      "Invalid approval inbox",
    );
  }

  const wrapper =
    raw as Record<string, unknown>;

  const value =
    wrapper.success === true
      ? wrapper.data
      : raw;

  if (
    !value ||
    typeof value !== "object"
  ) {
    throw new Error(
      "Invalid approval inbox data",
    );
  }

  const rows =
    (
      value as Record<
        string,
        unknown
      >
    ).items;

  expect(
    Array.isArray(rows),
  ).toBe(true);

  return rows as ApprovalTask[];
}

test.describe(
  "SS13 — Employee approvals",
  () => {
    test(
      "P23: Assigned approval visible; unrelated account denied",
      async ({ browser }, info) => {
        const head =
          await browser.newContext();

        const other =
          await browser.newContext();

        try {
          await loginViaApi(
            head,
            "EMP_F",
          );

          await loginViaApi(
            other,
            "EMP_A",
          );

          const headApp =
            await getApplicationContext(
              head,
            );

          const otherApp =
            await getApplicationContext(
              other,
            );

          expect(
            headApp.roles,
          ).toEqual(["EMPLOYEE"]);

          expect(
            headApp.permissions,
          ).toContain(
            "APPROVAL_VIEW_OWN",
          );

          const tasks =
            await pendingTasks(head);

          const task = tasks.find(
            (row) =>
              row.instanceId &&
              row.requester?.id !==
                otherApp.user.userId,
          );

          test.skip(
            !task,
            "NOT VERIFIED: Provision a disposable approval assigned to EMP_F and unrelated to EMP_A.",
          );

          const approved =
            await head.request.get(
              `/api/approval/instances/${task!.instanceId}`,
            );

          expect(
            approved.status(),
          ).toBe(200);

          const unrelated =
            await other.request.get(
              `/api/approval/instances/${task!.instanceId}`,
            );

          expect(
            [403, 404],
          ).toContain(
            unrelated.status(),
          );

          const page =
            await head.newPage();

          await page.goto(
            `/app/approvals/${task!.instanceId}`,
          );

          await expect(
            page.getByText(
              /approval/i,
            ).first(),
          ).toBeVisible();

          await saveEvidence(
            page,
            info,
            "approval-isolation",
            {
              assignedReadStatus:
                approved.status(),
              unrelatedReadStatus:
                unrelated.status(),
            },
          );
        } finally {
          await head.close();
          await other.close();
        }
      },
    );

    test(
      "P23: Authorized decision on disposable development task",
      async ({ browser }, info) => {
        test.skip(
          process.env
            .SS13_ALLOW_APPROVAL_WRITE !==
            "YES",
          "NOT VERIFIED: Real approval writes are disabled until SS13_ALLOW_APPROVAL_WRITE=YES and disposable data exist.",
        );

        const context =
          await browser.newContext();

        try {
          await loginViaApi(
            context,
            "EMP_F",
          );

          const tasks =
            await pendingTasks(context);

          const task =
            tasks.find(
              (row) =>
                row.allowedActions?.includes(
                  "APPROVE",
                ),
            );

          test.skip(
            !task,
            "NOT VERIFIED: EMP_F has no disposable task available to approve.",
          );

          const detailResponse =
            await context.request.get(
              `/api/approval/instances/${task!.instanceId}`,
            );

          expect(
            detailResponse.status(),
          ).toBe(200);

          const raw =
            await detailResponse.json();

          const detail =
            raw?.success === true
              ? raw.data
              : raw;

          expect(
            detail.myTask?.taskId,
          ).toBe(task!.taskId);

          const response =
            await context.request.post(
              `/api/approval/tasks/${task!.taskId}/decision`,
              {
                headers: {
                  "Idempotency-Key":
                    randomUUID(),
                },
                data: {
                  action: "APPROVE",
                  comment:
                    "SS13 disposable development verification",
                  expectedVersion:
                    detail.myTask.version,
                },
              },
            );

          expect(
            response.status(),
          ).toBe(200);

          const page =
            await context.newPage();

          await page.goto(
            `/app/approvals/${task!.instanceId}`,
          );

          await saveEvidence(
            page,
            info,
            "approval-decision",
            {
              responseStatus:
                response.status(),
            },
          );
        } finally {
          await context.close();
        }
      },
    );
  },
);
