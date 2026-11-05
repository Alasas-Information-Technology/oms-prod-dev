"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";

function Users2Content() {
  const router = useRouter();
  const searchParams = useSearchParams();

  React.useEffect(() => {
    const q = searchParams.toString();
    router.replace(q ? `/app/administration/users?${q}` : "/app/administration/users");
  }, [router, searchParams]);

  return (
    <div className="p-8 text-center text-sm text-muted-foreground">
      Redirecting to User Administration...
    </div>
  );
}

export default function Users2Redirect() {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Loading...</div>}>
      <Users2Content />
    </React.Suspense>
  );
}