import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";
import { PasswordFields, clearSecrets } from "@/components/auth/PasswordFields";
import { addUser, updateUser, managedUsers, failure } from "@/lib/api/vendors";
import type { ManagedUser } from "@/lib/vendor-portal/types";

export function Method() {
  const [direct, set] = useState(false);
  return (
    <fieldset className="grid gap-3">
      <legend>Account setup</legend>
      <div className="grid grid-cols-2 gap-2">
        {["Send an invitation", "Add the user myself"].map((label, i) => (
          <label
            key={label}
            className="flex min-h-12 items-center gap-2 rounded-md border p-2"
          >
            <input
              type="radio"
              name="method"
              value={i ? "TEMPORARY_PASSWORD" : "INVITE"}
              checked={direct === Boolean(i)}
              onChange={() => set(Boolean(i))}
            />
            {label}
          </label>
        ))}
      </div>
      {direct && <PasswordFields />}
    </fieldset>
  );
}
export function account(data: FormData) {
  const method = data.get("method");
  const result = {
    displayName: data.get("displayName"),
    email: data.get("email"),
    method,
    password:
      method === "TEMPORARY_PASSWORD" ? data.get("password") : undefined,
  };
  for (const field of ["method", "password", "repeat", "displayName", "email"])
    data.delete(field);
  return result;
}

function UserForm({
  id,
  user,
  saved,
}: {
  id: string;
  user?: ManagedUser;
  saved: (name?: string) => void;
}) {
  const [open, set] = useState(false),
    [dirty, mark] = useState(false),
    [saving, busy] = useState(false),
    [error, show] = useState("");
  const label = user ? "Set a new temporary password" : "Add user";
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (
          !saving &&
          (next || !dirty || confirm("Discard unsaved changes?"))
        ) {
          set(next);
          mark(false);
          show("");
        }
      }}
    >
      <SheetTrigger asChild>
        <Button className="min-h-11" variant="outline">
          {label}
        </Button>
      </SheetTrigger>
      <SheetContent className="overflow-y-auto p-4">
        <SheetTitle>{label}</SheetTitle>
        <form
          className="grid gap-4 [&_input]:min-h-11"
          onChange={() => mark(true)}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              data = new FormData(form);
            busy(true);
            show("");
            try {
              if (user) {
                await updateUser(
                  id,
                  user.userId,
                  { password: data.get("password") },
                  "temporary-password",
                );
                saved(user.displayName);
              } else {
                const fields = account(data);
                await addUser(id, { ...fields, isAdmin: data.has("admin") });
                saved(fields.password ? String(fields.displayName) : undefined);
              }
              set(false);
              mark(false);
            } catch (err) {
              show(failure(err));
            } finally {
              clearSecrets(form);
              busy(false);
            }
          }}
        >
          {user ? (
            <PasswordFields />
          ) : (
            <>
              <label>
                Name
                <Input required name="displayName" />
              </label>
              <label>
                Email
                <Input required name="email" type="email" />
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" name="admin" />
                Administrator
              </label>
              <Method />
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <Button className="min-h-12 text-secondary" disabled={saving}>
            Save user
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
export function Accounts({ id, manage }: { id: string; manage: boolean }) {
  const client = useQueryClient();
  const users = useQuery({
    queryKey: ["vendors", id, "users"],
    queryFn: () => managedUsers(id),
  });
  const [error, show] = useState(""),
    [notice, tell] = useState<string>(),
    [saving, busy] = useState(false);
  function saved(name?: string) {
    tell(name);
    show("");
    void client.invalidateQueries({ queryKey: ["vendors"] });
  }
  return (
    <div className="space-y-4 p-3">
      {manage && <UserForm id={id} saved={saved} />}
      {notice && (
        <p role="status">
          Account created. Share the temporary password with <bdi>{notice}</bdi>{" "}
          yourself. They must change it when they first sign in.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {users.isError && <p role="alert">Could not load users.</p>}
      {users.data?.map((u) => {
        const off = u.status === "INACTIVE";
        function action(label: string, data: object, resend = false) {
          return (
            <Button
              variant="outline"
              className="min-h-11"
              disabled={saving}
              onClick={async () => {
                busy(true);
                try {
                  await updateUser(
                    id,
                    u.userId,
                    data,
                    resend ? "resend" : undefined,
                  );
                  saved();
                } catch (err) {
                  show(failure(err));
                } finally {
                  busy(false);
                }
              }}
            >
              {label}
            </Button>
          );
        }
        return (
          <article className="space-y-2 border-t py-4" key={u.userId}>
            <h2 className="font-semibold">
              <bdi>{u.displayName}</bdi>
              {u.isAdmin && " · Administrator"}
            </h2>
            <p>
              {u.statusText} · {u.lastSignInText}
            </p>
            {manage && (
              <div className="flex flex-wrap gap-2">
                {u.status === "INVITED" &&
                  action("Resend invitation", {}, true)}
                <UserForm id={id} user={u} saved={saved} />
                {action(
                  u.isAdmin ? "Remove administrator" : "Make administrator",
                  { isAdmin: !u.isAdmin },
                )}
                {action(off ? "Reactivate" : "Deactivate", { active: off })}
                {u.status === "LOCKED" && action("Unlock", { unlock: true })}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
