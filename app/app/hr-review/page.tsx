import { redirect } from "next/navigation";

export default function HrReviewPage() {
  redirect("/app/approvals?tab=mine");
}