import { redirect } from "next/navigation";

export default function HrSendBackPage() {
  redirect("/app/approvals?tab=mine");
}
