import { redirect } from 'next/navigation';

type Props = {
  params: Promise<{ employeeId: string }>;
  searchParams: Promise<{ tab?: string; field?: string }>;
};

export default async function EditEmployeePage({ params, searchParams }: Props) {
  const { employeeId } = await params;
  const { tab, field } = await searchParams;
  const query = new URLSearchParams({ edit: tab || 'personal' });
  if (field) query.set('field', field);
  redirect(`/app/employees/${encodeURIComponent(employeeId)}?${query}`);
}
