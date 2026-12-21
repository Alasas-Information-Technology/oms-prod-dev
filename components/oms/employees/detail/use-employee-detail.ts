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
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useEmployeeProfile(
  id: string,
  asOf?: number | string | null,
): UseEmployeeProfileResult {
  const key = cacheKey(id, asOf);
  const [profile, setProfile] = React.useState<EmployeeProfile | null>(
    () => profileCache.get(key) ?? null,
  );
  const [loading, setLoading] = React.useState<boolean>(
    () => !profileCache.has(key),
  );
  const [error, setError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState<number>(0);

  const reload = React.useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  React.useEffect(() => {
    if (!id) return;

    let active = true;
    const cached = profileCache.get(key);
    if (cached) {
      setProfile(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);

    getEmployeeProfile(id, asOf)
      .then((res) => {
        if (!active) return;
        if (!res?.employee) {
          throw new Error('Employee profile data is incomplete.');
        }
        profileCache.set(key, res);
        setProfile(res);
      })
      .catch((err) => {
        if (!active || cached) return;
        setError(err instanceof Error ? err.message : 'Could not load employee profile.');
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, asOf, key, reloadNonce]);

  return { profile, loading, error, reload };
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
  const key = cacheKey(id, asOf);
  const [overview, setOverview] = React.useState<EmployeeOverviewResponse | null>(
    () => overviewCache.get(key) ?? null,
  );
  const [loading, setLoading] = React.useState<boolean>(
    () => !overviewCache.has(key),
  );
  const [error, setError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState<number>(0);

  const reload = React.useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  React.useEffect(() => {
    if (!id) return;

    let active = true;
    const cached = overviewCache.get(key);
    if (cached) {
      setOverview(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);

    getEmployeeOverview(id, asOf)
      .then((res) => {
        if (!active) return;
        overviewCache.set(key, res);
        setOverview(res);
      })
      .catch((err) => {
        if (!active) return;
        // Failure of overview never affects profile; keep cached data if present.
        if (!cached) {
          setError(err instanceof Error ? err.message : 'Could not load employee overview.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, asOf, key, reloadNonce]);

  return { overview, loading, error, reload };
}

