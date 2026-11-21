
import { WorkEntryEditor } from "@/components/work-management/WorkEntryEditor";

type Props = {
  searchParams: Promise<{
    date?: string;
  }>;
};

export default async function AddWorkPage({
  searchParams,
}: Props) {
  const params = await searchParams;

  return <WorkEntryEditor initialDate={params.date} />;
}
