'use client';

import * as React from 'react';
import {
  getEmployeeProfile,
  getEmployeeOverview,
  type EmployeeProfile,
} from '@/lib/api/employees';
import type { EmployeeOverviewResponse } from './types';

// In-memory cache so a returning employee record paints its header at once
// while fresh data loads in the background.
const profileCache = new Map<string, EmployeeProfile>();
const overviewCache = new Map<string, EmployeeOverviewResponse>();

function cacheKey(id: string, asOf?: number | string | null): string {
  return `${id}:${asOf ?? 'current'}`;
}

export interface UseEmployeeProfileResult {
  profile: EmployeeProfile | null;
  versionMissing: boolean;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

type Version = number | string | null | undefined;

function useRecordRead<T>(
  id: string,
  asOf: Version,
  cache: Map<string, T>,
  read: (id: string, version: Version) => Promise<T>,
) {
  const key = cacheKey(id, asOf);
  const [attempt, reload] = React.useReducer((n: number) => n + 1, 0);
  const [result, setResult] = React.useState<{
    key: string;
    attempt: number;
    data?: T;
    error?: Error & { status?: number };
  }>();

  React.useEffect(() => {
    if (!id) return;
    let active = true;
    read(id, asOf).then(data => {
      if (!active) return;
      cache.set(key, data);
      setResult({ key, attempt, data });
    }).catch(error => {
      if (!active) return;
      if (error?.status === 403 || error?.status === 404) cache.delete(key);
      setResult({ key, attempt, error });
    });
    return () => { active = false; };
  }, [id, asOf, key, attempt, cache, read]);

  // A response for a different version must never appear under the new heading.
  const current = result?.key === key && result.attempt === attempt ? result : undefined;
  const data = current?.data ?? cache.get(key) ?? null;
  return { data, loading: !data && !current, error: data ? undefined : current?.error, reload };
}

async function readProfile(id: string, asOf: Version) {
  const profile = await getEmployeeProfile(id, asOf);
  if (!profile?.employee) throw new Error('Employee profile data is incomplete.');
  return profile;
}

export function useEmployeeProfile(id: string, asOf?: Version): UseEmployeeProfileResult {
  const { data, loading, error, reload } = useRecordRead(id, asOf, profileCache, readProfile);
  const versionMissing = Boolean(asOf && error?.status === 404 &&
    /^Version \d+ not found(?: for this employee)?\.?$/i.test(error.message));
  return { profile: data, loading, error: error?.message ?? null, reload, versionMissing };
}

export interface UseEmployeeOverviewResult {
  overview: EmployeeOverviewResponse | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useEmployeeOverview(
  id: string,
  asOf?: number | string | null,
): UseEmployeeOverviewResult {
  const { data, loading, error, reload } = useRecordRead(id, asOf, overviewCache, getEmployeeOverview);
  return { overview: data, loading, error: error?.message ?? null, reload };
}
