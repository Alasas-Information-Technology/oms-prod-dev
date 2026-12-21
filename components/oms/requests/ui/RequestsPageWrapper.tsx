"use client";

import { RequestsList } from "./RequestsList";
import { useAuth } from "@/context/AuthContext";

export function RequestsPageWrapper() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="bg-card text-foreground font-sans antialiased flex flex-col relative">
      <main className="flex w-full flex-col pb-4 md:pb-8">
        <RequestsList personaRole={user.roles?.[0]} personaId={user.userId} />
      </main>
    </div>
  );
}
