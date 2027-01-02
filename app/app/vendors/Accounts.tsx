import { Users, Settings2, ShieldCheck } from "lucide-react";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
      <RadioGroup
        name="method"
        aria-label="Account setup"
        value={direct ? "TEMPORARY_PASSWORD" : "INVITE"}
        onValueChange={(value) => set(value === "TEMPORARY_PASSWORD")}
        className="sm:grid-cols-2"
      >
        {["Send an invitation", "Add the user myself"].map((label, i) => (
          <Label
            key={label}
            className="min-h-12 cursor-pointer rounded-md border p-2 text-sm font-medium has-[[aria-checked=true]]:border-primary"
          >
            <RadioGroupItem value={i ? "TEMPORARY_PASSWORD" : "INVITE"} />
            {label}
          </Label>
        ))}
      </RadioGroup>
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
        <Button
          size="sm"
          className="max-md:min-h-11"
          variant={user ? "outline" : "default"}
        >
          {label}
        </Button>
      </SheetTrigger>
      <SheetContent className="overflow-y-auto p-4">
        <SheetTitle>{label}</SheetTitle>
        <form
          className="grid gap-4"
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
                await addUser(id, { ...fields, isVendorAdmin: data.has("admin") });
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
              <Label className="grid gap-1 text-sm font-medium">
                Name
                <Input required name="displayName" />
              </Label>
              <Label className="grid gap-1 text-sm font-medium">
                Email
                <Input required name="email" type="email" />
              </Label>
              <Label className="min-h-11 text-sm font-medium">
                <Checkbox name="admin" />
                Administrator
              </Label>
              <Method />
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <Button
            type="submit"
            className="min-h-12 text-secondary"
            disabled={saving}
          >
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
    [feedback, setFeedback] = useState(""),
    [saving, busy] = useState(false);
  function saved(name?: string, message = "Invitation sent.") {
    setFeedback(name ? "" : message);
    tell(name);
    show("");
    void client.invalidateQueries({ queryKey: ["vendors"] });
  }
  return (
    <div className="divide-y px-4 text-sm sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-2 py-2.5">
        <h2 className="text-sm flex items-center gap-2 font-semibold">
          <Users
            className="size-4 text-secondary dark:text-primary"
            aria-hidden
          />
          Portal users{" "}
          {users.data && <Badge tone="accent">{users.data.length}</Badge>}
        </h2>
        {manage && <UserForm id={id} saved={saved} />}
      </header>
      {users.isPending && (
        <p role="status" className="py-4">
          Loading portal users…
        </p>
      )}
      {users.data?.length === 0 && (
        <p className="py-4 text-muted-foreground">No portal users yet.</p>
      )}
      {feedback && (
        <p
          role="status"
          className="py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300"
        >
          {feedback}
        </p>
      )}
      {notice && (
        <p role="status" className="py-2 text-sm">
          Share the temporary password with <bdi>{notice}</bdi> yourself. They
          must change it when they first sign in.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {users.isError && (
        <p role="alert">
          Could not load users.{" "}
          <Button size="sm" variant="outline" onClick={() => users.refetch()}>
            Try again
          </Button>
        </p>
      )}
      {users.data?.map((u) => {
        const off = u.status === "INACTIVE";
        function action(
          label: string,
          data: object,
          postAction?: "resend" | "unlock",
        ) {
          return (
            <Button
              variant="outline"
              size="sm"
              className="max-md:min-h-11"
              disabled={saving}
              onClick={async () => {
                busy(true);
                setFeedback("");
                tell(undefined);
                show("");
                try {
                  await updateUser(id, u.userId, data, postAction);
                  saved(
                    undefined,
                    postAction === "resend"
                      ? "Invitation resent."
                      : postAction === "unlock"
                        ? "User unlocked."
                        : "User updated.",
                  );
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
          <Collapsible
            className="flex flex-wrap items-center justify-between gap-2 py-2.5"
            key={u.userId}
          >
            <div className="min-w-0 flex-1 basis-44 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="text-sm font-semibold">
                  <bdi>{u.displayName}</bdi>
                </h3>
                <Badge
                  tone={
                    u.status === "ACTIVE"
                      ? "success"
                      : off
                        ? "neutral"
                        : u.status === "LOCKED"
                          ? "danger"
                          : "warning"
                  }
                >
                  {u.statusText}
                </Badge>
                {u.isVendorAdmin && (
                  <Badge tone="accent">
                    <ShieldCheck aria-hidden />
                    Administrator
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {u.lastSignInText}
              </p>
            </div>
            {manage && (
              <>
                <div className="flex flex-wrap gap-2">
                  {u.status === "LOCKED" && action("Unlock", {}, "unlock")}
                  {u.status === "INVITED" &&
                    action("Resend invitation", {}, "resend")}
                  <CollapsibleTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      className="max-md:min-h-11"
                      aria-label={`Manage ${u.displayName}`}
                    >
                      <Settings2 aria-hidden />
                      Manage
                    </Button>
                  </CollapsibleTrigger>
                </div>
                <CollapsibleContent className="flex w-full flex-wrap gap-2 rounded-md bg-muted/40 p-2">
                  <UserForm id={id} user={u} saved={saved} />
                  {action(
                    u.isVendorAdmin
                      ? "Remove administrator"
                      : "Make administrator",
                    { isVendorAdmin: !u.isVendorAdmin },
                  )}
                  {action(off ? "Reactivate" : "Deactivate", { isActive: off })}
                </CollapsibleContent>
              </>
            )}
          </Collapsible>
        );
      })}
    </div>
  );
}
