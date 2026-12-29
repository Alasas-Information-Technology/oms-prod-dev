"use client";

import { useAuth } from "@/context/AuthContext";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import { FestivalThemesPage } from "@/components/festival/admin/FestivalThemesPage";

export default function AdministrationFestivalThemesPage() {
  const { user } = useAuth();
  if (!user) return null;

  if (!userHasPermission(user.permissions, "FESTIVAL_THEME_MANAGE")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-xl font-semibold text-foreground">
          You don&apos;t have access to Festival themes.
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ask an administrator if you need the FESTIVAL_THEME_MANAGE permission.
        </p>
      </div>
    );
  }

  return <FestivalThemesPage />;
}
