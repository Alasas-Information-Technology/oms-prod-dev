import { expect, test } from "@playwright/test";

test("F-K3 changes one rated pillar with a reason and shows the history", async ({ page, request }) => {
  const caseId = process.env.E2E_KSCR_CASE_ID;
  const candidateId = process.env.E2E_KSCR_CANDIDATE_ID;
  test.skip(!caseId || !candidateId, "An isolated scored KSCR case and candidate are required.");
  const read = await request.get("/api/selection/candidates/" + encodeURIComponent(candidateId!) + "/evidence");
  expect(read.ok()).toBeTruthy();
  const data = await read.json();
  expect(data.candidateRef).toMatch(/^ZZ_E2E/);
  const pillar = data.cvScores.find((score: { canChange: boolean; levels?: unknown[] }) => score.canChange && score.levels?.length);
  const previous = pillar.levels.find((level: { scorePct: number }) => level.scorePct === pillar.scorePct);
  const choice = pillar.levels.find((level: { scorePct: number }) => level.scorePct !== pillar.scorePct && level.scorePct !== pillar.aiScorePct);
  expect(previous).toBeTruthy();
  expect(choice).toBeTruthy();
  try {
    await page.goto(`/app/sourcing/${encodeURIComponent(caseId!)}/candidates/${encodeURIComponent(candidateId!)}/evidence`);
    const form = page.getByRole("heading", { name: pillar.pillarName, exact: true }).locator("..").locator("form");
    await form.getByRole("radio", { name: `${choice.label} · ${choice.scorePct}` }).check();
    await expect(form.getByRole("button", { name: "Change" })).toBeDisabled();
    await form.getByLabel(/Reason/).fill("Verify fixture level change");
    await form.getByRole("button", { name: "Change" }).click();
    await expect(page.getByText("Verify fixture level change", { exact: true })).toBeVisible();
  } finally {
    const restored = await request.put(`/api/selection/evaluations/${data.evaluationId}/pillars/${pillar.pillarCode}`, { data: { level: previous.level, reason: "Restore fixture rating" } });
    expect(restored.ok()).toBeTruthy();
  }
});
