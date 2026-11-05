
"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  UserRound,
  X,
} from "lucide-react";

interface ProfileField {
  key: string;
  label: string;
  value: string | number | boolean | null;
}

interface ProfileItem {
  itemKey: string | null;
  fields: ProfileField[];
}

interface ProfileSection {
  id: string;
  title: string;
  editable: boolean;
  status: "READY" | "WORKING_ON_IT";
  fields: ProfileField[];
  items: ProfileItem[];
}

interface ProfileResponse {
  employee: {
    employeeCode: string;
    fullName: string;
    status: string | null;
  };
  version: number;
  canEditContact: boolean;
  sections: ProfileSection[];
}

interface AddressDraft {
  address: string;
  city: string;
  country: string;
}

interface EmergencyDraft {
  itemKey: string | null;
  name: string;
  relation: string;
  phone: string;
  mobile: string;
  email: string;
  isNew: boolean;
  deleted: boolean;
}

interface ContactDraft {
  mobile: string;
  personalEmail: string;
  presentAddress: AddressDraft;
  permanentAddress: AddressDraft;
  emergencyContacts: EmergencyDraft[];
}

function valueAsString(
  value: ProfileField["value"],
): string {
  if (value === null) return "";
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  return String(value);
}

function getValue(
  fields: ProfileField[],
  key: string,
): string {
  return valueAsString(
    fields.find(
      (field) => field.key === key,
    )?.value ?? null,
  );
}

function unwrap(
  body: unknown,
): unknown {
  if (
    body &&
    typeof body === "object" &&
    !Array.isArray(body)
  ) {
    const value = body as Record<
      string,
      unknown
    >;

    if (
      value.success === true &&
      value.data
    ) {
      return value.data;
    }
  }

  return body;
}

function makeDraft(
  profile: ProfileResponse,
): ContactDraft {
  const section = profile.sections.find(
    (entry) => entry.id === "contact",
  );

  const fields = section?.fields ?? [];

  return {
    mobile: getValue(fields, "mobile"),
    personalEmail: getValue(
      fields,
      "personalEmail",
    ),
    presentAddress: {
      address: getValue(
        fields,
        "present_address",
      ),
      city: getValue(
        fields,
        "present_city",
      ),
      country: getValue(
        fields,
        "present_country",
      ),
    },
    permanentAddress: {
      address: getValue(
        fields,
        "permanent_address",
      ),
      city: getValue(
        fields,
        "permanent_city",
      ),
      country: getValue(
        fields,
        "permanent_country",
      ),
    },
    emergencyContacts:
      (section?.items ?? []).map((item) => ({
        itemKey: item.itemKey,
        name: getValue(
          item.fields,
          "name",
        ),
        relation: getValue(
          item.fields,
          "relation",
        ),
        phone: getValue(
          item.fields,
          "phone",
        ),
        mobile: getValue(
          item.fields,
          "mobile",
        ),
        email: getValue(
          item.fields,
          "email",
        ),
        isNew: false,
        deleted: false,
      })),
  };
}

function readError(
  body: unknown,
  fallback: string,
): string {
  if (
    body &&
    typeof body === "object"
  ) {
    const record = body as Record<
      string,
      unknown
    >;

    if (typeof record.message === "string") {
      return record.message;
    }

    if (
      record.error &&
      typeof record.error === "object"
    ) {
      return readError(
        record.error,
        fallback,
      );
    }
  }

  return fallback;
}

function FieldInput({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "tel";
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-slate-700">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        maxLength={200}
        className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </label>
  );
}

function ContactEditor({
  initial,
  version,
  onCancel,
  onSaved,
}: {
  initial: ContactDraft;
  version: number;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const [draft, setDraft] =
    useState<ContactDraft>(initial);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  function setAddress(
    type:
      | "presentAddress"
      | "permanentAddress",
    key: keyof AddressDraft,
    value: string,
  ) {
    setDraft((current) => ({
      ...current,
      [type]: {
        ...current[type],
        [key]: value,
      },
    }));
  }

  function setEmergency(
    index: number,
    key:
      | "name"
      | "relation"
      | "phone"
      | "mobile"
      | "email",
    value: string,
  ) {
    setDraft((current) => ({
      ...current,
      emergencyContacts:
        current.emergencyContacts.map(
          (entry, position) =>
            position === index
              ? {
                  ...entry,
                  [key]: value,
                }
              : entry,
        ),
    }));
  }

  function removeEmergency(
    index: number,
  ) {
    setDraft((current) => ({
      ...current,
      emergencyContacts:
        current.emergencyContacts
          .map((entry, position) =>
            position === index
              ? { ...entry, deleted: true }
              : entry,
          )
          .filter(
            (entry) =>
              !(entry.isNew && entry.deleted),
          ),
    }));
  }

  async function save(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError(null);

    const changes: Record<
      string,
      unknown
    > = {
      expectedVersion: version,
    };

    if (draft.mobile !== initial.mobile) {
      changes.mobile = draft.mobile;
    }

    if (
      draft.personalEmail !==
      initial.personalEmail
    ) {
      changes.personalEmail =
        draft.personalEmail;
    }

    for (const type of [
      "presentAddress",
      "permanentAddress",
    ] as const) {
      if (
        JSON.stringify(draft[type]) !==
        JSON.stringify(initial[type])
      ) {
        changes[type] = draft[type];
      }
    }

    const emergencyChanges: Array<
      Record<string, unknown>
    > = [];

    for (const entry of draft.emergencyContacts) {
      const values = {
        name: entry.name,
        relation: entry.relation,
        phone: entry.phone,
        mobile: entry.mobile,
        email: entry.email,
      };

      if (entry.isNew && !entry.deleted) {
        emergencyChanges.push({
          action: "ADD",
          ...values,
        });
        continue;
      }

      if (!entry.itemKey) continue;

      if (entry.deleted) {
        emergencyChanges.push({
          action: "END",
          itemKey: entry.itemKey,
        });
        continue;
      }

      const original =
        initial.emergencyContacts.find(
          (item) =>
            item.itemKey === entry.itemKey,
        );

      if (!original) continue;

      const originalValues = {
        name: original.name,
        relation: original.relation,
        phone: original.phone,
        mobile: original.mobile,
        email: original.email,
      };

      if (
        JSON.stringify(values) !==
        JSON.stringify(originalValues)
      ) {
        emergencyChanges.push({
          action: "CHANGE",
          itemKey: entry.itemKey,
          ...values,
        });
      }
    }

    if (emergencyChanges.length) {
      changes.emergencyContacts =
        emergencyChanges;
    }

    if (
      Object.keys(changes).length === 1
    ) {
      setError(
        "No changes to save.",
      );
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        "/api/workforce/me/sections/contact",
        {
          method: "PUT",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify(changes),
        },
      );

      const body: unknown =
        await response.json().catch(
          () => null,
        );

      if (response.status === 409) {
        throw new Error(
          "Your profile was updated by someone else. Reload your profile before saving again.",
        );
      }

      if (!response.ok) {
        throw new Error(
          readError(
            body,
            "Unable to save contact details.",
          ),
        );
      }

      await onSaved();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to save changes.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={save}
      className="space-y-6 border-t border-slate-100 pt-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldInput
          label="Mobile Number"
          type="tel"
          value={draft.mobile}
          onChange={(mobile) =>
            setDraft((current) => ({
              ...current,
              mobile,
            }))
          }
        />

        <FieldInput
          label="Personal Email"
          type="email"
          value={draft.personalEmail}
          onChange={(personalEmail) =>
            setDraft((current) => ({
              ...current,
              personalEmail,
            }))
          }
        />
      </div>

      {(
        [
          [
            "presentAddress",
            "Present Address",
          ],
          [
            "permanentAddress",
            "Permanent Address",
          ],
        ] as const
      ).map(([type, title]) => (
        <div
          key={type}
          className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
        >
          <h3 className="text-sm font-bold text-slate-800">
            {title}
          </h3>

          <FieldInput
            label="Address"
            value={draft[type].address}
            onChange={(value) =>
              setAddress(
                type,
                "address",
                value,
              )
            }
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <FieldInput
              label="City"
              value={draft[type].city}
              onChange={(value) =>
                setAddress(
                  type,
                  "city",
                  value,
                )
              }
            />

            <FieldInput
              label="Country"
              value={draft[type].country}
              onChange={(value) =>
                setAddress(
                  type,
                  "country",
                  value,
                )
              }
            />
          </div>
        </div>
      ))}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-800">
            Emergency Contacts
          </h3>

          <button
            type="button"
            onClick={() =>
              setDraft((current) => ({
                ...current,
                emergencyContacts: [
                  ...current.emergencyContacts,
                  {
                    itemKey: null,
                    name: "",
                    relation: "",
                    phone: "",
                    mobile: "",
                    email: "",
                    isNew: true,
                    deleted: false,
                  },
                ],
              }))
            }
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="size-4" />
            Add Contact
          </button>
        </div>

        {draft.emergencyContacts.map(
          (entry, index) =>
            entry.deleted ? null : (
              <div
                key={
                  entry.itemKey ??
                  `new-${index}`
                }
                className="space-y-3 rounded-xl border border-slate-200 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-600">
                    Contact {index + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      removeEmergency(index)
                    }
                    className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                  >
                    <X className="size-4" />
                    Remove
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      ["name", "Name"],
                      [
                        "relation",
                        "Relationship",
                      ],
                      ["phone", "Phone"],
                      ["mobile", "Mobile"],
                      ["email", "Email"],
                    ] as const
                  ).map(([key, label]) => (
                    <FieldInput
                      key={key}
                      label={label}
                      type={
                        key === "email"
                          ? "email"
                          : key === "phone" ||
                              key === "mobile"
                            ? "tel"
                            : "text"
                      }
                      value={entry[key]}
                      onChange={(value) =>
                        setEmergency(
                          index,
                          key,
                          value,
                        )
                      }
                    />
                  ))}
                </div>
              </div>
            ),
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="min-h-11 rounded-lg border border-slate-200 px-5 text-sm font-semibold text-slate-700"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}

          {saving
            ? "Saving..."
            : "Save Changes"}
        </button>
      </div>
    </form>
  );
}

function ProfileSectionCard({
  section,
  onEdit,
  editing,
}: {
  section: ProfileSection;
  onEdit?: () => void;
  editing?: boolean;
}) {
  const [expanded, setExpanded] =
    useState(true);

  const hasDetails =
    section.fields.some(
      (field) => field.value !== null,
    ) ||
    section.items.length > 0;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            {section.title}
          </h2>

          {section.editable && (
            <p className="mt-1 text-xs text-slate-500">
              You can update this information.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {section.editable && onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold hover:bg-slate-50"
            >
              <Pencil className="size-3.5" />
              {editing ? "Editing" : "Edit"}
            </button>
          )}

          <button
            type="button"
            aria-label={
              expanded
                ? `Collapse ${section.title}`
                : `Expand ${section.title}`
            }
            aria-expanded={expanded}
            onClick={() =>
              setExpanded((value) => !value)
            }
            className="flex size-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            {expanded ? (
              <ChevronUp className="size-4" />
            ) : (
              <ChevronDown className="size-4" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="p-5">
          {section.status ===
          "WORKING_ON_IT" ? (
            <p className="text-sm font-semibold text-amber-700">
              Working on it — available soon.
            </p>
          ) : !hasDetails ? (
            <p className="text-sm text-slate-400">
              No information recorded.
            </p>
          ) : (
            <div className="space-y-5">
              {section.fields.length > 0 && (
                <dl className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                  {section.fields.map((field) => (
                    <div key={field.key}>
                      <dt className="text-xs font-medium text-slate-500">
                        {field.label}
                      </dt>
                      <dd className="mt-1 break-words text-sm font-semibold text-slate-800">
                        {valueAsString(
                          field.value,
                        ) || "—"}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {section.items.map(
                (item, index) => (
                  <div
                    key={
                      item.itemKey ??
                      index
                    }
                    className="rounded-lg border border-slate-100 bg-slate-50/50 p-4"
                  >
                    <p className="mb-3 text-xs font-bold text-slate-700">
                      Record {index + 1}
                    </p>

                    <dl className="grid gap-3 sm:grid-cols-2">
                      {item.fields.map(
                        (field) => (
                          <div key={field.key}>
                            <dt className="text-xs text-slate-500">
                              {field.label}
                            </dt>
                            <dd className="mt-1 break-words text-sm font-medium text-slate-800">
                              {valueAsString(
                                field.value,
                              ) || "—"}
                            </dd>
                          </div>
                        ),
                      )}
                    </dl>
                  </div>
                ),
              )}
            </div>
          )}

          {!section.editable &&
            section.status === "READY" && (
              <p className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-400">
                To change this, contact HR.
              </p>
            )}
        </div>
      )}
    </div>
  );
}

export default function MyProfilePage() {
  const [profile, setProfile] =
    useState<ProfileResponse | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [editing, setEditing] =
    useState(false);

  const [success, setSuccess] =
    useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        "/api/workforce/me/profile",
        {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        },
      );

      const raw: unknown =
        await response.json().catch(
          () => null,
        );

      if (!response.ok) {
        throw new Error(
          readError(
            raw,
            "Unable to load your profile.",
          ),
        );
      }

      const result = unwrap(raw);

      if (
        !result ||
        typeof result !== "object" ||
        !Array.isArray(
          (result as ProfileResponse).sections,
        )
      ) {
        throw new Error(
          "The employee profile response is incomplete.",
        );
      }

      setProfile(
        result as ProfileResponse,
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to load your profile.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div
        role="status"
        className="space-y-4"
      >
        <div className="h-28 animate-pulse rounded-xl bg-slate-100" />

        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className="h-52 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="rounded-xl border border-red-100 bg-white p-8 text-center">
        <AlertCircle className="mx-auto size-8 text-red-500" />

        <h2 className="mt-4 text-base font-bold">
          Unable to load My Profile
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          {error ??
            "Your profile is unavailable."}
        </p>

        <button
          type="button"
          onClick={() => void load()}
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white"
        >
          <RefreshCw className="size-4" />
          Retry
        </button>
      </div>
    );
  }

  const contact =
    profile.sections.find(
      (section) =>
        section.id === "contact",
    );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex size-14 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <UserRound className="size-7" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {profile.employee.fullName ||
                "My Profile"}
            </h1>

            <p className="mt-1 text-xs text-slate-500">
              Employee Code:{" "}
              {profile.employee.employeeCode}
            </p>
          </div>
        </div>

        {profile.employee.status && (
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
            {profile.employee.status}
          </span>
        )}
      </div>

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-green-100 bg-green-50 p-3 text-sm font-medium text-green-700"
        >
          <CheckCircle2 className="size-4" />
          {success}
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {profile.sections.map((section) => (
          <div
            key={section.id}
            className={
              section.id === "contact"
                ? "lg:col-span-2"
                : ""
            }
          >
            <ProfileSectionCard
              section={section}
              editing={
                section.id === "contact" &&
                editing
              }
              onEdit={
                section.id === "contact" &&
                profile.canEditContact
                  ? () => {
                      setEditing((value) => !value);
                      setSuccess(null);
                    }
                  : undefined
              }
            />

            {section.id === "contact" &&
              editing &&
              contact && (
                <div className="mt-3 rounded-xl border border-blue-100 bg-white p-5 shadow-sm">
                  <h2 className="mb-2 text-base font-bold text-slate-900">
                    Edit Contact Information
                  </h2>

                  <p className="mb-5 text-xs text-slate-500">
                    Changes are recorded in your
                    employee profile history.
                  </p>

                  <ContactEditor
                    initial={makeDraft(profile)}
                    version={profile.version}
                    onCancel={() =>
                      setEditing(false)
                    }
                    onSaved={async () => {
                      await load();
                      setEditing(false);
                      setSuccess(
                        "Your contact information has been updated.",
                      );
                    }}
                  />
                </div>
              )}
          </div>
        ))}
      </div>
    </div>
  );
}
