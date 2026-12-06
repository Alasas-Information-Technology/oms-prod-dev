/**
 * Profile Photo URL Helper
 * Conforming to Spec Sections 7.3 and 8.4.
 * Generates immutable versioned URLs (?size=&v=) to leverage long-lived caching.
 */

export type PhotoSize = 64 | 256 | "64" | "256" | "original";

export interface EmployeePhotoTarget {
  id?: string;
  employeeId?: string;
  photoVersion?: string | number | null;
  photoFileId?: string | number | null;
  photo_version?: string | number | null;
}

/**
 * Returns the photo URL for an employee with size and version query parameters.
 * If employee has a photoVersion or photoFileId, the URL appends `&v=<version>`
 * enabling browsers to cache it immutably.
 *
 * @param employee Target employee record or employee id string
 * @param size Desired thumbnail size (64, 256, or 'original')
 */
export function photoUrl(
  employee: EmployeePhotoTarget | string | null | undefined,
  size: PhotoSize = 256
): string {
  if (!employee) return "";

  let id: string | undefined;
  let version: string | number | null | undefined;

  if (typeof employee === "string") {
    id = employee.trim();
  } else {
    id = (employee.id || employee.employeeId || "").trim();
    version =
      employee.photoVersion ??
      employee.photoFileId ??
      employee.photo_version ??
      null;
  }

  if (!id) return "";

  const cleanSize = String(size);
  const base = `/api/workforce/employees/${encodeURIComponent(id)}/photo`;

  const params = new URLSearchParams();
  params.set("size", cleanSize);

  if (version !== null && version !== undefined && String(version).trim()) {
    params.set("v", String(version).trim());
  }

  return `${base}?${params.toString()}`;
}

