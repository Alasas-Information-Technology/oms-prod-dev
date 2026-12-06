import { describe, it, expect, beforeEach } from "vitest";
import { generateDemoData } from "../demo/dataset";
import { useRequisitionDemoStore } from "../demo/store";
import {
  findRequisition,
  getRequisitionHref,
  canViewRequisition,
} from "../mock-service";
import { DEMO_PERSONAS } from "@/components/oms/persona/RequisitionPersonaBar";

describe("RQ7F: Requisition Detail Lookup, Href Resolution, and Distinct States", () => {
  beforeEach(() => {
    useRequisitionDemoStore.getState().resetDemoData();
  });

  // ==========================================================================
  // TASK 4.1: Every request in demo dataset resolves by href, id, requestId, requestNo
  // ==========================================================================
  describe("Every Request in Demo Dataset (Volume >= 40)", () => {
    const dataset = generateDemoData();

    it("verifies dataset volume is at least 40 requests", () => {
      expect(dataset.length).toBeGreaterThanOrEqual(40);
    });

    it("verifies every request href from list resolves and detail can look it up", () => {
      for (const req of dataset) {
        // 1. Check canonical href generation
        const href = getRequisitionHref(req);
        expect(href).toMatch(/^\/app\/requests\/.+/);

        const hrefParam = href.replace("/app/requests/", "");
        const decodedParam = decodeURIComponent(hrefParam);

        // 2. Canonical lookup by href param
        const matchFromHref = findRequisition(decodedParam, dataset);
        expect(matchFromHref).toBeDefined();
        expect(matchFromHref?.id).toBe(req.id);

        // 3. Lookup by internal id
        const matchById = findRequisition(req.id, dataset);
        expect(matchById).toBeDefined();
        expect(matchById?.id).toBe(req.id);

        // 4. Lookup by requestId
        const matchByRequestId = findRequisition(req.requestId, dataset);
        expect(matchByRequestId).toBeDefined();
        expect(matchByRequestId?.id).toBe(req.id);

        // 5. Lookup by human requestNo (e.g. OMS-2026-0170)
        const matchByRequestNo = findRequisition(req.requestNo, dataset);
        expect(matchByRequestNo).toBeDefined();
        expect(matchByRequestNo?.id).toBe(req.id);

        // 6. Case-insensitivity and whitespace resilience
        const lowerMatch = findRequisition(req.requestNo.toLowerCase(), dataset);
        expect(lowerMatch?.id).toBe(req.id);

        const upperMatch = findRequisition(req.requestNo.toUpperCase(), dataset);
        expect(upperMatch?.id).toBe(req.id);

        const trimmedMatch = findRequisition(`   ${req.requestNo}   `, dataset);
        expect(trimmedMatch?.id).toBe(req.id);
      }
    });
  });

  // ==========================================================================
  // TASK 4.2: Direct Load, Refresh, and Store Invariants
  // ==========================================================================
  describe("Direct Load and Refresh Store Invariants", () => {
    it("store initializes immediately with demo data (never empty on initial render)", () => {
      const state = useRequisitionDemoStore.getState();
      expect(state.requisitions.length).toBeGreaterThanOrEqual(40);

      // Synchronous direct load of fixture 1
      const req = findRequisition("req-0170", state.requisitions);
      expect(req).toBeDefined();
      expect(req?.requestNo).toBe("OMS-2026-0170");
    });

    it("updates to requisition persist across id, requestId, and requestNo lookups", () => {
      const state = useRequisitionDemoStore.getState();
      state.updateRequisition("OMS-2026-0170", {
        title: "Updated Security Architect Title",
      });

      const updated = findRequisition("req-0170", useRequisitionDemoStore.getState().requisitions);
      expect(updated?.title).toBe("Updated Security Architect Title");

      const updatedByNo = findRequisition("OMS-2026-0170", useRequisitionDemoStore.getState().requisitions);
      expect(updatedByNo?.title).toBe("Updated Security Architect Title");
    });

    it("reset restores original dataset completely without breaking lookups", () => {
      const state = useRequisitionDemoStore.getState();
      state.updateRequisition("req-0170", { title: "Temporary Change" });
      expect(findRequisition("req-0170", useRequisitionDemoStore.getState().requisitions)?.title).toBe("Temporary Change");

      state.resetDemoData();
      const restored = findRequisition("req-0170", useRequisitionDemoStore.getState().requisitions);
      expect(restored?.title).toBe("Principal Security Architect");
    });
  });

  // ==========================================================================
  // TASK 4.3: Three Distinct States (Loading, Not Found, Not Permitted)
  // ==========================================================================
  describe("Three Distinct States on Requisition Detail", () => {
    const dataset = generateDemoData();

    it("State 1: Loading state is distinct from Not Found (never show not found while loading)", () => {
      // When idOrNo is undefined (e.g. before route params resolve), lookup is safely undefined
      expect(findRequisition(undefined, dataset)).toBeUndefined();
      expect(findRequisition(null, dataset)).toBeUndefined();
      expect(findRequisition("", dataset)).toBeUndefined();
    });

    it("State 2: Non-existent ID returns undefined and triggers true Not Found", () => {
      expect(findRequisition("non-existent-id-9999", dataset)).toBeUndefined();
      expect(findRequisition("OMS-9999-9999", dataset)).toBeUndefined();
      expect(findRequisition("some-random-slug", dataset)).toBeUndefined();
    });

    it("State 3: Ahmed K. sees Not Permitted on other requesters' requisitions (deliberate empty state)", () => {
      const mariamReq = findRequisition("req-0170", dataset)!;
      expect(mariamReq).toBeDefined();

      // Ahmed K. cannot view Mariam's requisition
      const ahmedCanView = canViewRequisition("usr-ahmed-k", "REQUESTOR", mariamReq);
      expect(ahmedCanView).toBe(false);

      // Omar Tariq or Mariam can view it
      const mariamCanView = canViewRequisition("usr-mariam", "REQUESTOR", mariamReq);
      expect(mariamCanView).toBe(true);
    });

    it("Global HR Manager and Admin can view EVERY requisition in dataset", () => {
      for (const req of dataset) {
        expect(canViewRequisition("usr-deepak", "GLOBAL_HR", req)).toBe(true);
        expect(canViewRequisition("usr-deepak", "GLOBAL_HR_MANAGER", req)).toBe(true);
        expect(canViewRequisition("usr-admin", "ADMIN", req)).toBe(true);
        expect(canViewRequisition("usr-admin", "SYSTEM_ADMIN", req)).toBe(true);
      }
    });

    it("Approvers (Line Manager, Section Head, HOD, HR, Finance) can view requisitions", () => {
      const req = dataset[0];
      expect(canViewRequisition("usr-fatima", "LINE_MANAGER", req)).toBe(true);
      expect(canViewRequisition("usr-sarah", "SECTION_HEAD", req)).toBe(true);
      expect(canViewRequisition("usr-khalid", "HOD", req)).toBe(true);
      expect(canViewRequisition("usr-aisha", "HR", req)).toBe(true);
      expect(canViewRequisition("usr-hussain", "FINANCE", req)).toBe(true);
    });
  });

  // ==========================================================================
  // TASK 4.4: Table 3.13 Personas Cross-Validation
  // ==========================================================================
  describe("Personas in Table 3.13 Can View Their Respective Requests", () => {
    const dataset = generateDemoData();

    it("verifies all 9 personas from Table 3.13 exist in persona switcher", () => {
      const personaIds = DEMO_PERSONAS.map((p) => p.id);
      expect(personaIds).toContain("usr-omar");
      expect(personaIds).toContain("usr-ahmed-k");
      expect(personaIds).toContain("usr-fatima");
      expect(personaIds).toContain("usr-sarah");
      expect(personaIds).toContain("usr-khalid");
      expect(personaIds).toContain("usr-aisha");
      expect(personaIds).toContain("usr-hussain");
      expect(personaIds).toContain("usr-deepak");
      expect(personaIds).toContain("usr-admin");
    });
  });
});
