"use client";

import { Suspense } from 'react';
import { Wizard } from '@/components/request-flow/Wizard';

export default function CreateRequestWizardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Loading requisition wizard...</div>}>
      <Wizard />
    </Suspense>
  );
}
