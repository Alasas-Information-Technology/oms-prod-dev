'use client';

import * as React from 'react';
import {
  getEmployeeProfile,
  getEmployeeOverview,
  type EmployeeProfile,
} from '@/lib/api/employees';
import type { EmployeeOverviewResponse } from './types';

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
  const [profile, setProfile] = React.useState<EmployeeProfile | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState<number>(0);

  const reload = React.useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  React.useEffect(() => {
    if (!id) return;

    let active = true;
    setLoading(true);
    setError(null);

    getEmployeeProfile(id, asOf)
      .then((res) => {
        if (!active) return;
        if (!res?.employee) {
          throw new Error('Employee profile data is incomplete.');
        }
        setProfile(res);
      })
      .catch((err) => {
        if (!active) return;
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
  }, [id, asOf, reloadNonce]);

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
  const [overview, setOverview] = React.useState<EmployeeOverviewResponse | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState<number>(0);

  const reload = React.useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  React.useEffect(() => {
    if (!id) return;

    let active = true;
    setLoading(true);
    setError(null);

    getEmployeeOverview(id, asOf)
      .then((res) => {
        if (!active) return;
        setOverview(res);
      })
      .catch((err) => {
        if (!active) return;
        // Failure of overview never affects profile; log or capture reason
        setError(err instanceof Error ? err.message : 'Could not load employee overview.');
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, asOf, reloadNonce]);

  return { overview, loading, error, reload };
}

