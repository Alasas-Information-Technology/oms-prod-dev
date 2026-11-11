"use client";

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createDraft } from '@/lib/request-flow/api';

function NewRequestRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const draft = await createDraft();
        if (!mounted) return;
        const pref = searchParams.get('preferredRoute');
        const query = pref ? `?preferredRoute=${encodeURIComponent(pref)}` : '';
        router.replace(`/app/requests/${draft.id}/edit${query}`);
      } catch (err) {
        console.error('Failed to create draft', err);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, [router, searchParams]);

  return (
    <div className="p-8 text-center text-sm text-muted-foreground">
      Preparing requisition draft...
    </div>
  );
}

export default function CreateRequestWizardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-muted-foreground">
          Preparing requisition draft...
        </div>
      }
    >
      <NewRequestRedirect />
    </Suspense>
  );
}
