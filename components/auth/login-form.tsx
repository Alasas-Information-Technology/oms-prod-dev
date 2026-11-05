
"use client";

import {
  useState,
} from "react";

import {
  cn,
} from "@/components/ui/utils";

import {
  motion,
  AnimatePresence,
} from "motion/react";

import {
  Button,
} from "@/components/ui/button";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
  Field,
  FieldGroup,
  FieldSeparator,
} from "@/components/ui/field";

import RHFInput from "@/components/ui/formfields/RHFInput";

import {
  z,
} from "zod";

import {
  zodResolver,
} from "@hookform/resolvers/zod";

import {
  useForm,
  FormProvider,
  type SubmitHandler,
} from "react-hook-form";

import {
  fetchLoginLandingContext,
  resolvePostLoginDestination,
} from "@/lib/self-service/login-landing";

const schema = z.object({
  Username: z.string()
    .min(
      3,
      "Username is required",
    ),

  Password: z.string()
    .min(
      8,
      "Password must be at least 8 characters",
    ),
});

type FormFields =
  z.infer<typeof schema>;

function errorText(
  error: unknown,
): string {
  if (
    error instanceof Error &&
    error.message
  ) {
    return error.message;
  }

  return "An unexpected error occurred.";
}

function requiresRevokeConfirmation(
  error: unknown,
): boolean {
  if (
    !error ||
    typeof error !== "object"
  ) {
    return false;
  }

  const value =
    error as {
      code?: unknown;
      message?: unknown;
    };

  return (
    value.code ===
      "CONFIRM_REVOKE_OLDEST" ||
    value.message ===
      "CONFIRM_REVOKE_OLDEST"
  );
}

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const {
    login,
  } = useAuth();

  const [error, setError] =
    useState<string | null>(
      null,
    );

  const [
    showRevokeConfirm,
    setShowRevokeConfirm,
  ] = useState(false);

  const [
    revokingOldest,
    setRevokingOldest,
  ] = useState(false);

  const form =
    useForm<FormFields>({
      resolver:
        zodResolver(
          schema as any,
        ),

      defaultValues: {
        Username: "",
        Password: "",
      },
    });

  const {
    handleSubmit,
    formState: {
      isSubmitting,
    },
  } = form;

  async function signIn(
    username: string,
    password: string,
    confirmRevokeOldest = false,
  ) {
    const session =
      await login(
        username,
        password,
        confirmRevokeOldest,
      );

    if (!session) {
      throw new Error(
        "The signed-in session could not be loaded.",
      );
    }

    const isVendor =
      session.userType?.toUpperCase() ===
      "VENDOR";

    // Vendor users retain the existing
    // Vendor Portal login behaviour.
    const context =
      isVendor
        ? null
        : await fetchLoginLandingContext();

    const requestedNext =
      new URLSearchParams(
        window.location.search,
      ).get("next");

    const destination =
      resolvePostLoginDestination(
        session,
        context,
        requestedNext,
      );

    // Preserve the existing full-page
    // navigation after successful login.
    window.location.replace(
      destination,
    );
  }

  const onSubmit:
    SubmitHandler<FormFields> =
    async (data) => {
      setError(null);

      try {
        await signIn(
          data.Username,
          data.Password,
        );
      } catch (cause) {
        if (
          requiresRevokeConfirmation(
            cause,
          )
        ) {
          setShowRevokeConfirm(
            true,
          );
          return;
        }

        setError(
          errorText(cause),
        );
      }
    };

  async function handleConfirmRevoke() {
    setShowRevokeConfirm(false);
    setError(null);
    setRevokingOldest(true);

    try {
      const values =
        form.getValues();

      await signIn(
        values.Username,
        values.Password,
        true,
      );
    } catch (cause) {
      setError(
        errorText(cause),
      );
    } finally {
      setRevokingOldest(false);
    }
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-6",
        className,
      )}
      {...props}
    >
      <Card className="relative overflow-hidden border-border/50 shadow-sm! py-10 px-6">
        <CardHeader className="mb-6 flex flex-col gap-0">
          <CardDescription className="text-md text-muted-foreground">
            Welcome to DIEZ OMS
          </CardDescription>

          <h1 className="text-2xl font-extrabold">
            Sign In with your account
          </h1>
        </CardHeader>

        <CardContent>
          <FormProvider {...form}>
            <form
              onSubmit={
                handleSubmit(
                  onSubmit,
                )
              }
            >
              <FieldGroup>
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{
                        opacity: 0,
                        height: 0,
                      }}
                      animate={{
                        opacity: 1,
                        height: "auto",
                      }}
                      exit={{
                        opacity: 0,
                        height: 0,
                      }}
                      transition={{
                        duration: 0.3,
                        ease: "easeInOut",
                      }}
                      className="overflow-hidden"
                    >
                      <div
                        role="alert"
                        className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"
                      >
                        {error}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <RHFInput
                  name="Username"
                  label="Username"
                  type="text"
                  placeholder="Enter username"
                />

                <RHFInput
                  name="Password"
                  label="Password"
                  type="password"
                  placeholder="*********"
                />

                <div className="mt-2 flex justify-end">
                  <a
                    href="#"
                    className="text-sm underline-offset-4 hover:underline"
                  >
                    Forgot your password?
                  </a>
                </div>

                <Field>
                  <Button
                    type="submit"
                    size="lg"
                    disabled={
                      isSubmitting ||
                      revokingOldest
                    }
                  >
                    {isSubmitting
                      ? "Logging in..."
                      : "Login"}
                  </Button>
                </Field>

                <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
                  Or continue with
                </FieldSeparator>

                <Field>
                  <Button
                    variant="outline"
                    size="lg"
                    type="button"
                    className="gap-2"
                  >
                    <img
                      src="/microft-logo.png"
                      alt="Microsoft"
                      className="h-5 w-5"
                    />
                    Login with Microsoft
                  </Button>
                </Field>
              </FieldGroup>
            </form>
          </FormProvider>
        </CardContent>
      </Card>

      <AlertDialog
        open={showRevokeConfirm}
        onOpenChange={
          setShowRevokeConfirm
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Maximum Sessions Reached
            </AlertDialogTitle>

            <AlertDialogDescription>
              You have reached the maximum
              number of active sessions.
              Do you want to sign out from
              your oldest session to
              continue logging in?
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={revokingOldest}
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              disabled={revokingOldest}
              onClick={() => {
                void handleConfirmRevoke();
              }}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {revokingOldest
                ? "Signing in..."
                : "Yes, Sign Out Oldest"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
