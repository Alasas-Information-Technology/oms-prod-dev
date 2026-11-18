import { redirect } from 'next/navigation';
import { AdviceScreen } from '@/components/request-flow/AdviceScreen';

export default async function AdvicePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ draft: string }>;
}) {
  const { id } = await params;
  const { draft } = await searchParams;
  if (!/^\d+$/.test(draft)) redirect(`/app/requests/${id}/edit`);
  return <AdviceScreen id={id} expectedVersion={Number(draft)} />;
}
