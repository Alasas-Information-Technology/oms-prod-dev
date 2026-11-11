"use client";

import React from "react";
import { IdentityHealthPanel } from "@/components/identity/IdentityHealthPanel";
import { GlassBackground } from "@/components/ui/GlassBackground";

export default function IdentityHealthPage() {
  return (
    <div className="flex-1 w-full max-w-[1400px] mx-auto p-4 md:p-6 space-y-6 pb-20">
      <GlassBackground />
      <IdentityHealthPanel />
    </div>
  );
}

