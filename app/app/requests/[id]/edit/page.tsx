import { Suspense } from 'react';
import { Wizard } from '@/components/request-flow/Wizard';

interface EditRequestPageProps {
  params: Promise<{ id: string }>;
}

async function EditRequestWizard({ params }: EditRequestPageProps) {
  const { id } = await params;
  // Draft switching must reset the wizard's local form state and save queue.
  return <Wizard key={id} initialDraftId={id} />;
}

export default function EditRequestPage({ params }: EditRequestPageProps) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Resuming requisition wizard...</div>}>
      <EditRequestWizard params={params} />
    </Suspense>
  );
}

