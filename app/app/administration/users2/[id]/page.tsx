"use client";
 
import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
 
export default function User2DetailRedirect() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const userId = params?.id as string;
 
  React.useEffect(() => {
    const q = searchParams.toString();
    const target = q
      ? `/app/administration/users/${userId}?${q}`
      : `/app/administration/users/${userId}`;
    router.replace(target);
  }, [router, searchParams, userId]);
 
  return (
    <div className="p-8 text-center text-sm text-muted-foreground">
      Redirecting to User Profile...
    </div>
  );
}