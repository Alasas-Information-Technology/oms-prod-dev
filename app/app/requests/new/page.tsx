"use client";

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Wizard } from '@/components/request-flow/Wizard';
import SidebarInsetLoader from '@/components/ui/sidebarinsetloader';

function WizardWrapper() {
  const searchParams = useSearchParams();
  const draftId = searchParams.get('draft') || undefined;
  return <Wizard initialDraftId={draftId} />;
}

export default function CreateRequestWizardPage() {
  return (
    <Suspense fallback={
      <SidebarInsetLoader
        label='Loading requisition wizard'
        sublabel='Please wait while we boot up the requisition wizard'
        placement="below-header"
        variant='grid' />
    }
    >
      <WizardWrapper />
    </Suspense>
  );
}
