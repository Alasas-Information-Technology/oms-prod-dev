"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Users, ArrowLeft, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

export default function UserImportRetiredPage() {
  const router = useRouter();

  return (
    <div className="p-6 space-y-6 w-full">
      <PageBarBreadcrumbs
        crumbs={[
          { label: "Administration", href: "/app/administration/settings" },
          { label: "Users", href: "/app/administration/users" },
          { label: "Bulk Import", isCurrent: true },
        ]}
      />
      <button
        onClick={() => router.push("/app/administration/users")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="size-3.5" />
        <span>Back to Users List</span>
      </button>

      <Card className="border-border/60 shadow-xs max-w-2xl mx-auto mt-8">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto size-12 rounded-full bg-amber-500/10 flex items-center justify-center mb-3">
            <ShieldAlert className="size-6 text-amber-600" />
          </div>
          <CardTitle className="text-xl font-bold">User Bulk Import Retired</CardTitle>
          <CardDescription className="text-sm mt-1">
            Bulk creation of internal user accounts outside the employee master has been retired per Specification Section 10.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-4 text-center">
          <p className="text-xs text-muted-foreground">
            Internal users must be provisioned through the employee record. To onboard staff in bulk or provision portal access for existing employees, please use Employee Import or Portal Access Provisioning.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => router.push("/app/administration/users")}
            >
              Return to Users
            </Button>
            <Button
              onClick={() => router.push("/app/administration/portal-access")}
              className="gap-1.5 shadow-xs"
            >
              <Users className="size-4" />
              Go to Portal Access
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
