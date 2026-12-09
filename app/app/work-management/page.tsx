
import { WorkManagementWorkspace } from "@/components/work-management/WorkManagementWorkspace";

type Props = {
  searchParams: Promise<{
    date?: string;
  }>;
};

export default async function WorkManagementPage({
  searchParams,
}: Props) {
  const params = await searchParams;

  return (
    <WorkManagementWorkspace
      initialDate={params.date}
    />
  );
}
