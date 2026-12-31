"use client";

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
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldGroup,
  FieldSeparator
} from "@/components/ui/field";
import { cn } from "@/components/ui/utils";
import { useAuth } from "@/context/AuthContext";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import RHFInput from "@/components/ui/formfields/RHFInput";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, SubmitHandler, useForm } from "react-hook-form";
import { z } from "zod";
import Loader from "../ui/loader";

const schema = z.object({
  Username: z.string().min(1, "Work email is required"),
  Password: z.string().min(8, "Password must be at least 8 characters"),
});

type FormFields = z.infer<typeof schema>;



const SIGNOUT_OLDEST_MSG = `You are already logged in on too many devices. Would you like to log out of the oldest one to continue here?`

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showRevokeConfirm, setShowRevokeConfirm] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);

  const form = useForm<FormFields>({
    resolver: zodResolver(schema),
    defaultValues: {
      Username: "",
      Password: "",
    },
  });

  const {
    handleSubmit,
    formState: { isSubmitting },
  } = form;

  const onSubmit: SubmitHandler<FormFields> = async (data) => {
    setError(null);
    try {
      const sanitizedUsername = data.Username.trim().toLowerCase();
      const session = await login(sanitizedUsername, data.Password);
      window.location.replace(session?.userType === "VENDOR" ? "/vendor" : "/app");
    } catch (error) {
      const err = error as { code?: string; message?: string } | null;
      if (err?.code === "PASSWORD_CHANGE_REQUIRED") {
        window.location.replace("/choose-password");
      } else if (err?.code === "TEMPORARY_PASSWORD_EXPIRED") {
        setError("Your temporary password has expired. Ask DIEZ for a new one.");
      } else if (err?.code === "CONFIRM_REVOKE_OLDEST" || err?.message === "CONFIRM_REVOKE_OLDEST") {
        setShowRevokeConfirm(true);
      } else {
        setError("Invalid work email or password. Please check your credentials.");
      }
    }
  };

  const handleConfirmRevoke = async () => {
    setIsRevoking(true);
    setError(null);
    try {
      const sanitizedUsername = form.getValues().Username.trim().toLowerCase();
      const session = await login(sanitizedUsername, form.getValues().Password, true);
      setShowRevokeConfirm(false);
      window.location.replace(session?.userType === "VENDOR" ? "/vendor" : "/app");
    } catch (error) {
      setShowRevokeConfirm(false);
      const code = (error as { code?: string })?.code;
      if (code === "PASSWORD_CHANGE_REQUIRED") return window.location.replace("/choose-password");
      if (code === "TEMPORARY_PASSWORD_EXPIRED") return setError("Your temporary password has expired. Ask DIEZ for a new one.");
      setError("Invalid work email or password. Please check your credentials.");
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-5", className)} {...props}>
      <div>
        <h1 className="text-base font-medium tracking-tight text-foreground sm:text-xl">
          Welcome Back!
        </h1>
        <p className="mt-1 text-xs text-muted-foreground dark:text-slate-400">
          Sign in to your DIEZ OMS account below
        </p>
      </div>

      <FormProvider {...form}>
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup className="gap-4">
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                    {error}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <Field>
              <Button
                variant="outline"
                size="lg"
                type="button"
                className="h-10 w-full gap-2.5 rounded-xl border-border bg-surface text-xs font-semibold text-foreground hover:bg-muted/60 dark:border-white/10 dark:bg-[#111722] dark:hover:bg-[#182030]"
              >
                <img
                  src="/microft-logo.png"
                  alt="Microsoft"
                  className="size-4"
                />
                Login with Microsoft
              </Button>
            </Field>

            <FieldSeparator className="*:data-[slot=field-separator-content]:bg-white dark:*:data-[slot=field-separator-content]:bg-[#0d121a] *:data-[slot=field-separator-content]:text-xs *:data-[slot=field-separator-content]:text-muted-foreground">
              or
            </FieldSeparator>

            <RHFInput
              name="Username"
              label="Work email"
              type="text"
              placeholder="name@company.com"
              className="[&_input]:h-10 [&_input]:rounded-xl [&_input]:text-xs dark:[&_input]:border-white/10 dark:[&_input]:bg-[#111722]"
            />

            <RHFInput
              name="Password"
              label="Password"
              type="password"
              placeholder="Enter your password"
              className="[&_input]:h-8 [&_input]:rounded-xl [&_input]:text-xs dark:[&_input]:border-white/10 dark:[&_input]:bg-[#111722]"
              labelAction={
                <a
                  href="mailto:support@diez.ae?subject=Password%20Reset%20Request"
                  className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline dark:text-[#6fc9c8] dark:hover:text-[#8fd9d8]"
                >
                  Forgot your password?
                </a>
              }
            />

            <Field className="pt-1">
              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting}
                className="h-10 w-full rounded-xl border-transparent bg-[#262c50] text-xs font-semibold text-white hover:bg-[#1e2342] dark:bg-[#6fc9c8] dark:text-[#091217] dark:hover:bg-[#5ab8b7]"
              >
                {isSubmitting ? (
                  <span className="flex items-center">
                    <Loader variant="morph" className="mr-2" size={16} label="Logging in..." />
                    Logging in...
                  </span>
                ) : (
                  "Continue"
                )}
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </FormProvider>
      {/* <FieldDescription className="px-6 text-center">
        By clicking continue, you agree to our <a href="/#security">Terms of Service</a>{" "}
        and <a href="/#security">Privacy Policy</a>.
      </FieldDescription> */}

      <AlertDialog open={showRevokeConfirm} onOpenChange={setShowRevokeConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Maximum Sessions Reached</AlertDialogTitle>
            <AlertDialogDescription>
              {SIGNOUT_OLDEST_MSG}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleConfirmRevoke();
              }}
              disabled={isRevoking}
            >
              {isRevoking ? <span className="flex items-center!"> <Loader variant="morph" className="mr-2" size={18} label="Signing out..." /> Signing out...</span> : "Yes, Sign Out Oldest"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
