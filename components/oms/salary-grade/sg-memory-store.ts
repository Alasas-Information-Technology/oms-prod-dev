"use client";

export type MasterStoreKind =
  | "category"
  | "designation"
  | "grade"
  | "tier"
  | "benefit";

export type MemoryMasterRecord = Record<
  string,
  string | null
>;

type Listener = () => void;

interface SalaryGradeMemoryStore {
  data: Record<
    MasterStoreKind,
    MemoryMasterRecord[]
  >;

  listeners: Set<Listener>;
}

type SalaryGradeGlobal = typeof globalThis & {
  __omsSalaryGradeMemoryStore__?: SalaryGradeMemoryStore;
};

const LEGACY_STORAGE_KEYS = [
  "oms.salary-grade.demo.v1",
  "oms.grade-configurations.demo.v2",
  "oms.category-master.demo.v1",
  "oms.deployment-model.demo.v1",
  "oms.designation-master.demo.v1",
  "oms.grade-master.demo.v1",
  "oms.dependency-tier-master.demo.v1",
  "oms.benefit-master.demo.v1",
] as const;

function getStore(): SalaryGradeMemoryStore {
  const scope =
    globalThis as SalaryGradeGlobal;

  if (
    !scope.__omsSalaryGradeMemoryStore__
  ) {
    scope.__omsSalaryGradeMemoryStore__ =
      {
        data: {
          category: [],
          designation: [],
          grade: [],
          tier: [],
          benefit: [],
        },

        listeners:
          new Set<Listener>(),
      };
  }

  return scope.__omsSalaryGradeMemoryStore__;
}

function emit() {
  for (const listener of getStore()
    .listeners) {
    listener();
  }
}

export function readMasterRecords(
  kind: MasterStoreKind,
): MemoryMasterRecord[] {
  return getStore().data[kind];
}

export function writeMasterRecords(
  kind: MasterStoreKind,
  records: MemoryMasterRecord[],
): void {
  getStore().data[kind] = records;

  emit();
}

export function subscribeMasterStore(
  listener: Listener,
): () => void {
  const store = getStore();

  store.listeners.add(listener);

  return () => {
    store.listeners.delete(listener);
  };
}

export function clearLegacySalaryGradeBrowserData(): void {
  if (
    typeof window === "undefined"
  ) {
    return;
  }

  for (const key of LEGACY_STORAGE_KEYS) {
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  }
}