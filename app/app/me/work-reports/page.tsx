import { WorkManagementWorkspace } from "@/components/work-management/WorkManagementWorkspace";
import { WorkEntryEditor } from "@/components/work-management/WorkEntryEditor";

export default async function WorkReports({ searchParams }: {
  searchParams: Promise<{ date?: string; editId?: string; day?: string }>;
}) {
  const { date, editId, day } = await searchParams;
  return (
    <>
      <WorkManagementWorkspace key={date ?? day} initialDate={date ?? day} />
      {date && <WorkEntryEditor key={date} initialDate={date} editId={editId} />}
    </>
  );
}
