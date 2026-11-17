"use client";

import { Suspense } from 'react';
import { Wizard } from '@/components/request-flow/Wizard';
import SidebarInsetLoader from '@/components/ui/sidebarinsetloader';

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
      <Wizard />
    </Suspense>
  );
}
