import { redirect } from "next/navigation";

export default function PlatformBroadcastsRedirect() {
  redirect("/app/emails/announcements");
}
