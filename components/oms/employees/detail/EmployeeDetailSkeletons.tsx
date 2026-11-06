'use client';

import { EmployeeDetailLoading } from './EmployeeDetailLoading';

// Compatibility exports for the detail preview route.
export function EmployeeDetailHeaderSkeleton() {
  return <EmployeeDetailLoading title="Loading employee profile" />;
}

export function EmployeeDetailRailSkeleton({ className }: { className?: string } = {}) {
  return <EmployeeDetailLoading title="Loading employee sections" description="Retrieving the sections available for this record." className={className} />;
}

export function EmployeeDetailContentSkeleton() {
  return <EmployeeDetailLoading title="Loading employee overview" description="Retrieving reporting relationships, leave balances and recent activity." />;
}
