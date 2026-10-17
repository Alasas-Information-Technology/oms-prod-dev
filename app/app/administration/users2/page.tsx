"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function Users2Redirect() {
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