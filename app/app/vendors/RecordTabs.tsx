import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { documents, upload, failure } from "@/lib/api/vendors";
import {
  departmentGroupsKey,
  listDepartmentGroups,
  getDepartmentGroup,
  saveDepartmentGroup,
} from "@/lib/api/vendor-groups";
import { companyUpload } from "@/lib/vendor-portal/api";
import Review from "./Review";

export function Documents({
  id,
  manage,
  review,
}: {
  id: string;
  manage: boolean;
  review: boolean;
}) {
  const result = useQuery({
    queryKey: ["vendors", id, "documents"],
    queryFn: () => documents(id),
  });
  const client = useQueryClient();
  const [message, show] = useState(""),
    [saving, busy] = useState(false);
  const refresh = () =>
    void client.invalidateQueries({ queryKey: ["vendors"] });
  return (
    <div className="divide-y p-3">
      <p role="status">
        {result.isError
          ? "Could not load documents."
          : result.isPending
            ? "Loading documents…"
            : message}
      </p>
      {result.data?.map((d) => (
        <article key={d.requirementId} className="space-y-3 py-4">
          <h2 className="font-semibold">{d.name}</h2>
          <p>
            {d.stateText} {d.latest?.rejectReason}
          </p>
          {d.versions.map((v) => (
            <p key={v.documentId}>
              {v.versionText} · <bdi>{v.fileName}</bdi>{" "}
              <a
                className="inline-flex min-h-11 items-center underline"
                href={
                  "/api/vendor-compliance/review/" +
                  encodeURIComponent(v.documentId) +
                  "/file"
                }
                target="_blank"
                rel="noreferrer"
              >
                Open file
              </a>
            </p>
          ))}
          {manage && (
            <details>
              <summary className="min-h-11 cursor-pointer">
                Upload for the vendor
              </summary>
              <form
                className="grid gap-3 [&_input]:min-h-11"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = e.currentTarget,
                    data = new FormData(form);
                  busy(true);
                  show("");
                  try {
                    const file = data.get("file") as File;
                    if (!d.rules.fileTypes.some(type=>file.type===(type==="PDF"?"application/pdf":"image/"+type.toLowerCase()))) {
                      show("Choose a supported document format.");
                      return;
                    }
                    if (file.size > d.rules.maxSizeMb * 1024 * 1024) {
                      show("File exceeds the size limit.");
                      return;
                    }
                    await upload(
                      id,
                      d.requirementId,
                      companyUpload(
                        file,
                        d,
                        String(data.get("documentNumber") ?? ""),
                        String(data.get("issueDate") ?? ""),
                        String(data.get("expiryDate") ?? ""),
                      ),
                    );
                    form.reset();
                    show("Document uploaded.");
                    refresh();
                  } catch (err) {
                    show(failure(err));
                  } finally {
                    busy(false);
                  }
                }}
              >
                <label>
                  File
                  <Input
                    required
                    type="file"
                    name="file"
                    accept={d.rules.fileTypes.map(type=>type==="JPEG"?".jpg,.jpeg":"."+type.toLowerCase()).join(",")}
                  />
                </label>
                {d.rules.documentNumber !== "NONE" && (
                  <label>
                    Document number
                    <Input name="documentNumber" />
                  </label>
                )}
                {d.rules.issueDate !== "NONE" && (
                  <label>
                    Issue date
                    <Input name="issueDate" type="date" />
                  </label>
                )}
                {d.rules.expiryRule !== "NONE" && (
                  <label>
                    Expiry date
                    <Input
                      required={d.rules.expiryRule === "REQUIRED"}
                      name="expiryDate"
                      type="date"
                    />
                  </label>
                )}
                <Button disabled={saving} className="min-h-12 text-secondary">
                  Upload
                </Button>
              </form>
            </details>
          )}
          {review && d.latest?.reviewState === "PENDING_REVIEW" && (
            <Review
              key={d.latest.documentId}
              documentId={d.latest.documentId}
              onReviewed={refresh}
            />
          )}
        </article>
      ))}
    </div>
  );
}
export function Departments({ id, manage }: { id: string; manage: boolean }) {
  const client = useQueryClient();
  const groups = useQuery({
    queryKey: [...departmentGroupsKey, "vendor", id],
    queryFn: async () => {
      const all = await listDepartmentGroups();
      return Promise.all(
        all.map(async (g) => {
          const group = await getDepartmentGroup(g.orgUnitId);
          return { ...g, member: group.vendors.some((v) => v.vendorId === id) };
        }),
      );
    },
  });
  const [error, show] = useState(""),
    [saving, busy] = useState(false);
  return (
    <div className="divide-y p-3">
      {groups.isError && <p role="alert">Could not load departments.</p>}
      {error && <p role="alert">{error}</p>}
      {groups.data?.map((g) => {
        const edit = manage && g.canManage;
        if (!edit && !g.member) return null;
        return (
          <form
            key={g.orgUnitId}
            className="flex flex-wrap items-end gap-3 py-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget,
                reason = String(new FormData(form).get("reason")).trim();
              busy(true);
              try {
                await saveDepartmentGroup(g.orgUnitId, {
                  add: g.member ? [] : [id],
                  remove: g.member ? [id] : [],
                  reason,
                });
                form.reset();
                show("");
                await client.invalidateQueries({
                  queryKey: departmentGroupsKey,
                });
                void client.invalidateQueries({ queryKey: ["vendors"] });
              } catch (err) {
                show(failure(err));
              } finally {
                busy(false);
              }
            }}
          >
            <bdi>{g.name}</bdi>
            {edit && (
              <>
                <label>
                  Reason
                  <Input
                    className="min-h-11"
                    name="reason"
                    required
                    minLength={3}
                    maxLength={400}
                  />
                </label>
                <Button
                  className="min-h-11"
                  variant="outline"
                  disabled={saving}
                >
                  {g.member ? "Remove" : "Add"}
                </Button>
              </>
            )}
          </form>
        );
      })}
    </div>
  );
}
