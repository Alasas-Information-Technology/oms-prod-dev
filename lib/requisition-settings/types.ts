export type SettingValue = number | boolean | string;

type SettingsUser = { userId: string; displayName: string };

export interface SettingItem {
  key: string;
  label: string;
  help: string;
  type: "INTEGER" | "DECIMAL" | "BOOLEAN" | "TEXT" | "ENUM";
  unit: string | null;
  min: number | null;
  max: number | null;
  step: number | null;
  pattern: string | null;
  options: { value: string; label: string }[] | null;
  default: SettingValue;
  value: SettingValue;
  isDefault: boolean;
  dependsOn: { key: string; equals: SettingValue } | null;
  note: string | null;
  modifiedAt: string | null;
  modifiedBy: SettingsUser | null;
}

export interface RequisitionSettings {
  revision: string;
  canManage: boolean;
  groups: { code: string; name: string; description: string; items: SettingItem[] }[];
  crossRules: { keys: string[]; text: string }[];
  links: { label: string; href: string }[];
  lastChange: { at: string; by: SettingsUser } | null;
}

export interface SaveSettingsInput {
  revision: string;
  reason: string;
  changes: { key: string; value: SettingValue }[];
}

type SavedChange = { key: string; oldValue: SettingValue; newValue: SettingValue };
export type SavedSettings = RequisitionSettings & { saved: SavedChange[] };

export interface SettingsHistory {
  items: {
    batchId: string;
    changedAt: string;
    changedBy: SettingsUser;
    reason: string;
    changes: (SavedChange & { label: string })[];
  }[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SettingsError {
  code: string;
  message: string;
  details?: {
    revision?: string;
    errors?: {
      key: string;
      code: "OUT_OF_RANGE" | "NOT_A_NUMBER" | "PATTERN" | "UNKNOWN_KEY" | "CROSS_RULE" | "NOT_IN_LIST";
      message: string;
    }[];
  };
}
