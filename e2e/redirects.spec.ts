import { test, expect } from "@playwright/test";

const redirects = [
  ["/users", "/app/administration/users"],
  ["/users/new", "/app/employees/new"],
  ["/users/vendors", "/app/administration/users?type=vendor"],
  ["/app/hr-review", "/app/approvals?tab=mine"],
  ["/app/procurement", "/app/sourcing"],
  ["/app/settings/functional-areas", "/app/settings/job-families"],
  ["/app/settings/job-descriptions", "/app/settings/job-families"],
  ["/app/administration/master-data/business-units", "/app/administration/organization?view=grouped&type=BU_SECTOR"],
  ["/app/administration/master-data/departments", "/app/administration/organization?view=grouped&type=DEPARTMENT"],
  ["/app/administration/master-data/sections", "/app/administration/organization?view=grouped&type=SECTION"],
  ["/app/administration/users/new", "/app/employees/new"],
  ["/users/sample", "/app/administration/users/sample"],
  ["/app/approvals/sample", "/app/approvals?task=sample"],
  ["/app/hr-review/sample/send-back", "/app/requests/sample"],
  ["/app/requests/sample/advice", "/app/requests/sample/edit"],
  ["/app/sourcing/sample", "/app/go/case/sample"],
  ["/app/sourcing/sample/candidates/sample/evidence", "/app/go/candidate/sample"],
  ["/app/sourcing/sample/candidates/sample", "/app/go/candidate/sample"],
  ["/app/selection/candidates/sample/evidence", "/app/go/candidate/sample"],
  ["/app/employees/sample/edit?tab=job&field=grade", "/app/employees/sample?edit=job&field=grade"],
  ["/app/employees/sample/edit", "/app/employees/sample?edit=personal"],
  ["/app/settings/approvals?processId=sample&tab=versions&step=one", "/app/settings/approvals/sample?tab=history&step=one"],
];

test("legacy navigation", async ({ request }) => {
  for (const [from, to] of redirects) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(308);
    const url = new URL(response.headers().location, response.url());
    expect(url.pathname + url.search, from).toBe(to);
  }
  for (const path of ["/c/sample", "/resource-requests/kit"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});
