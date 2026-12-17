import { redirect } from "next/navigation";
import { employeeAudience } from "@/lib/navigation/employee-access.server";
import { WorkManagementWorkspace } from "@/components/work-management/WorkManagementWorkspace";
import { WorkEntryEditor } from "@/components/work-management/WorkEntryEditor";

export default async function WorkReports({ searchParams }: {
  searchParams: Promise<{ date?: string; editId?: string; day?: string }>;
}) {
  const audience = await employeeAudience();
  if (audience !== "OUTSOURCED") redirect(audience ? "/app/me" : "/app/me/security");
  const { date, editId, day } = await searchParams;
  return (
    <>
      <WorkManagementWorkspace key={date ?? day} initialDate={date ?? day} />
      {date && <WorkEntryEditor key={date} initialDate={date} editId={editId} />}
    </>
  );
}
