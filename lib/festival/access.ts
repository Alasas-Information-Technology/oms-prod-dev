import { NextResponse } from "next/server";

/** Apply only to verified session claims. The API checks permissions independently. */
export function festivalPageDenial(pathname: string, permissions: readonly string[]) {
  if (pathname !== "/app/administration/festival-themes") return null;
  if (permissions.some(code => ["FESTIVAL_THEME_MANAGE", "*", "ALL"].includes(code))) return null;
  return new NextResponse("You don’t have access to this page.", {
    status: 403,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
