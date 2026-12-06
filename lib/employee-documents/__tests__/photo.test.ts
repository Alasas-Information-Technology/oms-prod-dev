import { describe, it, expect } from "vitest";
import { photoUrl } from "../photo";

describe("photoUrl helper", () => {
  it("returns empty string when employee is null or undefined", () => {
    expect(photoUrl(null)).toBe("");
    expect(photoUrl(undefined)).toBe("");
    expect(photoUrl("")).toBe("");
  });

  it("handles string employee id with default size 256", () => {
    expect(photoUrl("EMP-001")).toBe(
      "/api/workforce/employees/EMP-001/photo?size=256"
    );
  });

  it("handles string employee id with specified size", () => {
    expect(photoUrl("EMP-001", 64)).toBe(
      "/api/workforce/employees/EMP-001/photo?size=64"
    );
    expect(photoUrl("EMP-001", "original")).toBe(
      "/api/workforce/employees/EMP-001/photo?size=original"
    );
  });

  it("appends &v= when photoVersion is present for immutable caching", () => {
    const employee = {
      id: "emp-guid-123",
      employeeId: "EMP-001",
      photoVersion: "file-v1-uuid",
    };
    expect(photoUrl(employee, 256)).toBe(
      "/api/workforce/employees/emp-guid-123/photo?size=256&v=file-v1-uuid"
    );
  });

  it("supports photoFileId or snake_case photo_version", () => {
    const employeeA = {
      id: "emp-guid-456",
      photoFileId: "file-999",
    };
    expect(photoUrl(employeeA, 64)).toBe(
      "/api/workforce/employees/emp-guid-456/photo?size=64&v=file-999"
    );

    const employeeB = {
      employeeId: "EMP-789",
      photo_version: "v4",
    };
    expect(photoUrl(employeeB, "original")).toBe(
      "/api/workforce/employees/EMP-789/photo?size=original&v=v4"
    );
  });
});

