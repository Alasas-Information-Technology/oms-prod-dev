"use client";

import { use, Suspense } from 'react';
import { Wizard } from '@/components/request-flow/Wizard';

interface EditRequestPageProps {
  params: Promise<{ id: string }>;
}

function EditRequestWizard({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  return <Wizard initialDraftId={resolvedParams.id} presentation="worksheet" />;
}

export default function EditRequestPage({ params }: EditRequestPageProps) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Loading your request…</div>}>
      <EditRequestWizard params={params} />
    </Suspense>
  );
}

