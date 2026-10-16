/**
 * Test Suite for Requisition Draft Management Module
 * Validates localDraftRepository duplicate, discard, clean-empty, and draft lifecycle invariants.
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  LocalDraftRepository,
  clearDraftStore,
  isDraftEmpty,
  generateDraftNumber,
} from "../repository";
import type { Request } from "../types";

describe("Draft Management Module Lifecycle & Repository", () => {
  const TEST_USER = "usr-draft-manager-test";
  let repository: LocalDraftRepository;

  beforeEach(() => {
    clearDraftStore();
    repository = new LocalDraftRepository(60);
  });

  afterEach(() => {
    clearDraftStore();
  });

  describe("Duplicate Draft", () => {
    it("duplicates an existing draft with a new ID, incremented code, and reset version", async () => {
      const original = await repository.create(
        {
          title: "Principal Security Architect",
          justification: "Critical Q3 cloud compliance initiative for DIEZ infrastructure.",
          departmentName: "Digital Security",
          lines: [
            {
              id: "line-1",
              lineNo: 1,
              deploymentId: "dep-fulltime",
              categoryId: "cat-sec",
              designationId: "des-arch",
              designationName: "Principal Security Architect",
              resources: 2,
              months: 12,
              status: "DRAFT",
            },
          ],
        },
        TEST_USER
      );

      const duplicated = await repository.duplicate(original.id, TEST_USER);

      expect(duplicated).not.toBeNull();
      expect(duplicated?.id).toBeDefined();
      expect(duplicated?.id).not.toBe(original.id);
      expect(duplicated?.code).toMatch(/^REQ-\d{4}-\d{4}$/);
      expect(duplicated?.code).not.toBe(original.code);
      expect(duplicated?.version).toBe(1);
      expect(duplicated?.status).toBe("DRAFT");
      expect(duplicated?.title).toBe("Principal Security Architect (Copy)");
      expect(duplicated?.justification).toBe(original.justification);
      expect(duplicated?.departmentName).toBe("Digital Security");
      expect(duplicated?.lines?.length).toBe(1);
      expect(duplicated?.lines?.[0].resources).toBe(2);

      const all = await repository.list(TEST_USER);
      expect(all.length).toBe(2);
    });

    it("returns null when trying to duplicate a non-existent draft ID", async () => {
      const result = await repository.duplicate("non-existent-id", TEST_USER);
      expect(result).toBeNull();
    });
  });

  describe("Discard Draft", () => {
    it("permanently removes draft by ID or code", async () => {
      const draft = await repository.create(
        { justification: "Temporary draft to discard" },
        TEST_USER
      );

      expect((await repository.list(TEST_USER)).length).toBe(1);

      const removed = await repository.discard(draft.id, TEST_USER);
      expect(removed).toBe(true);

      expect((await repository.list(TEST_USER)).length).toBe(0);
      expect(await repository.get(draft.id, TEST_USER)).toBeNull();
    });

    it("returns false when attempting to discard a non-existent draft", async () => {
      const removed = await repository.discard("missing-draft-id", TEST_USER);
      expect(removed).toBe(false);
    });
  });

  describe("Blank / Empty Draft Cleanup", () => {
    it("distinguishes empty drafts from drafts with content", async () => {
      const empty1 = await repository.create({}, TEST_USER);
      const empty2 = await repository.create({ justification: "   " }, TEST_USER);
      const filled1 = await repository.create({ justification: "Active initiative" }, TEST_USER);
      const filled2 = await repository.create(
        {
          lines: [
            {
              id: "l1",
              lineNo: 1,
              deploymentId: "dep-1",
              categoryId: "cat-1",
              designationId: "des-1",
              status: "DRAFT",
            },
          ],
        },
        TEST_USER
      );

      expect(isDraftEmpty(empty1)).toBe(true);
      expect(isDraftEmpty(empty2)).toBe(true);
      expect(isDraftEmpty(filled1)).toBe(false);
      expect(isDraftEmpty(filled2)).toBe(false);
    });

    it("allows batch cleanup of empty drafts while preserving filled drafts", async () => {
      const empty1 = await repository.create({}, TEST_USER);
      const empty2 = await repository.create({}, TEST_USER);
      const filled = await repository.create(
        { justification: "Keep this critical draft" },
        TEST_USER
      );

      const allBefore = await repository.list(TEST_USER);
      expect(allBefore.length).toBe(3);

      // Clean empty drafts
      const emptyDrafts = allBefore.filter((d) => isDraftEmpty(d));
      for (const d of emptyDrafts) {
        await repository.discard(d.id, TEST_USER);
      }

      const allAfter = await repository.list(TEST_USER);
      expect(allAfter.length).toBe(1);
      expect(allAfter[0].id).toBe(filled.id);
      expect(allAfter[0].justification).toBe("Keep this critical draft");
    });
  });

  describe("Draft Expiry Calculation", () => {
    it("calculates age against retention policy correctly", async () => {
      const repoShort = new LocalDraftRepository(7); // 7 days retention
      const draft = await repoShort.create(
        { justification: "Expiring test draft" },
        TEST_USER
      );

      // Fresh draft is not expired
      const listFresh = await repoShort.list(TEST_USER);
      expect(listFresh.length).toBe(1);

      // Simulate expired draft by backdating updatedAt
      const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();
      await repoShort.save({ ...draft, updatedAt: eightDaysAgo }, TEST_USER);

      // Expired draft is cleaned upon listing
      const listExpired = await repoShort.list(TEST_USER);
      expect(listExpired.length).toBe(0);
    });
  });
});
