import { redirect } from "next/navigation";

export default async function EmailWordingDetailRedirect({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  redirect(`/app/emails/${encodeURIComponent(code)}`);
}
