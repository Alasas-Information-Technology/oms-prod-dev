import { ApprovalProcessEditor } from "@/components/approval/settings/ApprovalProcessEditor";

export default async function ApprovalProcessPage({ params, searchParams }: { params: Promise<{ processId: string }>; searchParams: Promise<{ view?: string }> }) {
  const { processId } = await params;
  const canvas = (await searchParams).view === "canvas";
  return <ApprovalProcessEditor canvas={canvas} key={`${processId}-${canvas}`} processId={processId} />;
}
