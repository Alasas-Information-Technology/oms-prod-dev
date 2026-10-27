import { describe, it, expect, beforeEach } from "vitest";
import { BrowserDraftStore, type EmployeeDraft } from "../draft-store";
import { INITIAL_EMPLOYEE_RECORD } from "../use-employee-form-state";
import { emptyHrmsExtras } from "@/components/oms/employees/employee-hrms";

describe("BrowserDraftStore", () => {
  let store: BrowserDraftStore;

  beforeEach(() => {
    // Clean up sessionStorage before each test
    if (typeof window !== "undefined") {
      for (let i = 0; i < window.sessionStorage.length; i++) {
        const key = window.sessionStorage.key(i);
        if (key && key.startsWith("diez-oms-employee-draft-v4:")) {
          window.sessionStorage.removeItem(key);
        }
      }
    }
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
      noneFlags: {},
      touched: {},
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
    expect(loaded?.ui?.noneFlags?.languages).toBe(true); // default from empty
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

  it("handles empty sessionStorage gracefully", async () => {
    const loaded = await store.load("any-id");
    expect(loaded).toBeNull();
  });

  it("preserves draft data across save/load cycles", async () => {
    const draftWithData: EmployeeDraft = {
      ...mockDraft,
      id: "draft-data-preserve",
      name: "Data Preserve Test",
      employeeNumber: "EMP-2026-010",
      position: "Test Position",
      department: "Test Dept",
      activeStep: 3,
      data: {
        employee: {
          ...INITIAL_EMPLOYEE_RECORD,
          employeeId: "EMP-2026-010",
          fullName: "Data Preserve Test",
          position: "Test Position",
          department: "Test Dept",
          dateOfJoin: "2026-01-15",
          dateOfBirth: "1990-05-15",
        },
        extras: {
          fields: {
            ...emptyHrmsExtras().fields,
            nationality: "United Arab Emirates",
            gender: "Female",
          },
          lists: {
            ...emptyHrmsExtras().lists,
            languages: [
              {
                id: "lang-1",
                name: "English",
                proficiency: "Native",
              },
            ],
          },
          reviewed: {
            additional: true,
          },
        },
      },
      ui: {
        noneFlags: {},
        touched: {
          identity: true,
          personal: true,
        },
      },
      createdAt: "2026-10-24T10:00:00.000Z",
      updatedAt: "2026-10-24T10:00:00.000Z",
    };

    await store.save(draftWithData);
    const loaded = await store.load("draft-data-preserve");

    expect(loaded).not.toBeNull();
    expect(loaded?.name).toBe("Data Preserve Test");
    expect(loaded?.employeeNumber).toBe("EMP-2026-010");
    expect(loaded?.position).toBe("Test Position");
    expect(loaded?.department).toBe("Test Dept");
    expect(loaded?.activeStep).toBe(3);
    expect(loaded?.data?.employee?.fullName).toBe("Data Preserve Test");
    expect(loaded?.data?.employee?.position).toBe("Test Position");
    expect(loaded?.data?.employee?.department).toBe("Test Dept");
    expect(loaded?.data?.extras?.fields?.nationality).toBe("United Arab Emirates");
    expect(loaded?.data?.extras?.fields?.gender).toBe("Female");
    expect(loaded?.data?.extras?.lists?.languages?.length).toBe(1);
    expect(loaded?.ui?.touched?.identity).toBe(true);
    expect(loaded?.ui?.touched?.personal).toBe(true);
  });
});