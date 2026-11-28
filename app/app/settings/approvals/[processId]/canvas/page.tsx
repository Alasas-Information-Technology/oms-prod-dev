import { ApprovalProcessEditor } from "@/components/approval/settings/ApprovalProcessEditor";

export default async function ApprovalCanvasPage({ params }: { params: Promise<{ processId: string }> }) {
  const { processId } = await params;
  return <ApprovalProcessEditor key={processId} processId={processId} canvas />;
}
