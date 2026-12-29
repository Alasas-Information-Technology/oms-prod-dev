"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

/**
 * The platform dashboard lives on /app.
 * Users without PLATFORM_DASHBOARD_VIEW receive 404 from layout.tsx.
 */
export default function PlatformIndexRedirect() {
  const router = useRouter();

  React.useEffect(() => {
    router.replace("/app");
  }, [router]);

  return null;
}
