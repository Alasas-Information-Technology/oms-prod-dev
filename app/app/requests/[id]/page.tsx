import React from "react";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

export default function RequestDetailPlaceholder({ params }: { params: { id: string } }) {
  return (
    <div className="bg-background min-h-screen text-foreground p-8">
      <div className="max-w-[1200px] mx-auto">
        <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium mb-8">
          <Link href="/app/workforce" className="hover:text-foreground transition-colors">Workforce</Link>
          <ChevronRight className="w-4 h-4" />
          <Link href="/app/requests" className="hover:text-foreground transition-colors">Resource Requests</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-foreground font-semibold">{params.id}</span>
        </div>

        <div className="bg-card p-20 rounded-xl border text-center shadow-sm">
          <h1 className="text-3xl font-bold tracking-tight mb-4">Request Detail Placeholder</h1>
          <p className="text-lg text-muted-foreground">
            This page will be built in P7. You navigated to request ID: <strong className="text-foreground font-semibold">{params.id}</strong>
          </p>
          <div className="mt-8">
            <Link href="/app/requests" className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground text-sm font-medium px-8 h-10 hover:bg-primary/90 transition-colors">
              Go back
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
