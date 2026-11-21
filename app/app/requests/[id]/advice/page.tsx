import { redirect } from 'next/navigation';

export default async function AdvicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/app/requests/${id}/edit`);
}
