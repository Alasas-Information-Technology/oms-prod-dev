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
  Card,
  CardContent,
  CardDescription,
  CardHeader
} from "@/components/ui/card";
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
import { getAppDisplayName } from "@/lib/intake/labels";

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
      const code = (error as {code?:string})?.code;
      if (code === "PASSWORD_CHANGE_REQUIRED") return window.location.replace("/choose-password");
      if (code === "TEMPORARY_PASSWORD_EXPIRED") return setError("Your temporary password has expired. Ask DIEZ for a new one.");
      setError("Invalid work email or password. Please check your credentials.");
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="relative overflow-hidden border-border/50 shadow-sm! px-4 py-6 sm:px-6 sm:py-10">
        <CardHeader className="mb-3 flex flex-col gap-0 sm:mb-6">
          <CardDescription className="text-muted-foreground text-md">
            Welcome to {getAppDisplayName()}
          </CardDescription>
          <h1 className="text-2xl font-extrabold">Sign In with your account</h1>
        </CardHeader>

        <CardContent>
          <FormProvider {...form}>
            <form onSubmit={handleSubmit(onSubmit)}>
              <FieldGroup>
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md">
                        {error}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <RHFInput
                  name="Username"
                  label="Work email"
                  type="text"
                  placeholder="name@company.com"
                />

                <RHFInput
                  name="Password"
                  label="Password"
                  type="password"
                  placeholder="Enter your password"
                />
                <div className="flex justify-end mt-2">
                  <a
                    href="mailto:support@diez.ae?subject=Password%20Reset%20Request"
                    className="text-sm underline-offset-4 hover:underline text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Forgot your password?
                  </a>
                </div>

                <Field>
                  <Button type="submit" size="lg" disabled={isSubmitting} className="border-transparent bg-foreground text-background hover:bg-foreground/90">
                    {isSubmitting ? <span className="flex items-center"><Loader variant="morph" className="mr-2" size={18} label="Logging in..." />Logging in...</span> : "Login"}
                  </Button>
                </Field>

                <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
                  Or continue with
                </FieldSeparator>

                <Field>
                  <Button variant="outline" size="lg" type="button" className="gap-2">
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
