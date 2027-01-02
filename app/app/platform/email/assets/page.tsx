import { redirect } from "next/navigation";

export default function PlatformAssetsRedirect() {
  redirect("/app/emails/brand");
}
