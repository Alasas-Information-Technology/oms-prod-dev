"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { OrgUnitDetailView } from "@/components/organization/OrgUnitDetailView";

export default function OrgUnitDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orgUnitId = params.id as string;

  return (
    <div className="space-y-6 p-6 pb-20">
      <PageBarBreadcrumbs
        crumbs={[
          { label: "Administration", href: "/app/administration/users" },
          { label: "Organization Structure", href: "/app/administration/organization" },
          { label: "Unit Details", isCurrent: true },
        ]}
      />
      {/* Back Button Navigation */}
      <div className="flex items-center justify-between">
        <Button asChild variant="ghost" size="sm" className="gap-2 text-xs text-muted-foreground hover:text-foreground">
          <Link href={`/app/administration/organization?unit=${orgUnitId}`}>
            <ArrowLeft className="h-4 w-4" />
            Open on Organization Chart
          </Link>
        </Button>
      </div>

      {/* Main Unit Detail View */}
      <OrgUnitDetailView
        unitId={orgUnitId}
        showOpenFullPage={false}
        onNavigateUnit={(targetId) => {
          if (!targetId) {
            router.push("/app/administration/organization");
          } else {
            router.push(`/app/administration/organization/${targetId}`);
          }
        }}
      />
    </div>
  );
}
