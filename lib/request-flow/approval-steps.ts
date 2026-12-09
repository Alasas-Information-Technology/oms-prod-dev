/**
 * Spec 16.4: One step table keyed by step key holds captions:
 * - SECTION_HEAD: "Confirms the need"
 * - DEPARTMENT_HEAD: "Department approval"
 * - HR: "People and policy check"
 * - FINANCE: "Allocates the missing budget"
 */
export const STEP_CAPTIONS: Record<string, string> = {
  SECTION_HEAD: 'Confirms the need',
  DEPARTMENT_HEAD: 'Department approval',
  HR: 'People and policy check',
  FINANCE: 'Allocates the missing budget',
};

export function getStepCaption(stepKey: string): string | null {
  return STEP_CAPTIONS[stepKey] ?? null;
}

/** Older request reads can use the username when a person's display name is missing. */
export function personDisplayName(name: string | null | undefined) {
  const displayName = name?.trim();
  return displayName && !displayName.includes('@') ? displayName : null;
}
