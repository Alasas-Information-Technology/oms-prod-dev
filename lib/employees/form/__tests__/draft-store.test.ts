import { describe, it, expect, beforeEach } from "vitest";
import { BrowserDraftStore, type EmployeeDraft } from "../draft-store";
import { INITIAL_EMPLOYEE_RECORD } from "../use-employee-form-state";
import { emptyHrmsExtras } from "@/components/oms/employees/employee-hrms";

describe("BrowserDraftStore", () => {
  let store: BrowserDraftStore;

  beforeEach(() => {
    store = new BrowserDraftStore();
  });

  const mockDraft: EmployeeDraft = {
    id: "draft-101",
    userId: "usr-omar",
    name: "Aisha Rahman",
    employeeNumber: "EMP-2026-004",
    position: "Senior Specialist",
    department: "Digital Services",
    activeStep: 2,
    data: {
      employee: {
        ...INITIAL_EMPLOYEE_RECORD,
        employeeId: "EMP-2026-004",
        fullName: "Aisha Rahman",
      },
      extras: emptyHrmsExtras(),
    },
    ui: {
      noneFlags: { languages: true },
      touched: { identity: true },
    },
    createdAt: "2026-10-24T10:00:00.000Z",
    updatedAt: "2026-10-24T10:00:00.000Z",
  };

  it("saves and loads a draft successfully", async () => {
    await store.save(mockDraft);
    const loaded = await store.load("draft-101");

    expect(loaded).not.toBeNull();
    expect(loaded?.id).toBe("draft-101");
    expect(loaded?.name).toBe("Aisha Rahman");
    expect(loaded?.userId).toBe("usr-omar");
    expect(loaded?.activeStep).toBe(2);
    expect(loaded?.ui?.noneFlags?.languages).toBe(true);
  });

  it("returns null for non-existent draft ID", async () => {
    const loaded = await store.load("non-existent-id");
    expect(loaded).toBeNull();
  });

  it("lists drafts sorted by latest updatedAt first", async () => {
    const draftA: EmployeeDraft = {
      ...mockDraft,
      id: "draft-a",
      name: "Draft A",
    };
    const draftB: EmployeeDraft = {
      ...mockDraft,
      id: "draft-b",
      name: "Draft B",
    };

    await store.save(draftA);
    // slight delay simulation
    await store.save(draftB);

    const list = await store.list();
    expect(list.length).toBe(2);
    expect(list[0].id).toBe("draft-b");
    expect(list[1].id).toBe("draft-a");
  });

  it("filters draft list by userId", async () => {
    const userDraft: EmployeeDraft = {
      ...mockDraft,
      id: "draft-user",
      userId: "usr-omar",
    };
    const otherDraft: EmployeeDraft = {
      ...mockDraft,
      id: "draft-other",
      userId: "usr-fatima",
    };

    await store.save(userDraft);
    await store.save(otherDraft);

    const omarDrafts = await store.list("usr-omar");
    expect(omarDrafts.length).toBe(1);
    expect(omarDrafts[0].id).toBe("draft-user");
  });

  it("clears a draft and removes it from the index", async () => {
    await store.save(mockDraft);
    expect(await store.load("draft-101")).not.toBeNull();

    await store.clear("draft-101");
    expect(await store.load("draft-101")).toBeNull();

    const list = await store.list();
    expect(list.some((d) => d.id === "draft-101")).toBe(false);
  });
});
