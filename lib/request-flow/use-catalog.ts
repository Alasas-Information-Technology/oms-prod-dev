/**
 * The request catalog, fetched once per page lifetime.
 */

import { useEffect, useState } from 'react';
import { getCatalog, readApiError } from './api';
import type { RequestCatalog } from './types';

let cachedCatalog: RequestCatalog | null = null;
let inFlight: Promise<RequestCatalog> | null = null;

function loadCatalog(): Promise<RequestCatalog> {
  if (cachedCatalog) return Promise.resolve(cachedCatalog);
  if (!inFlight) {
    inFlight = getCatalog()
      .then((catalog) => {
        cachedCatalog = catalog;
        return catalog;
      })
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
}

export function useCatalog() {
  const [catalog, setCatalog] = useState<RequestCatalog | null>(cachedCatalog);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Skip fetching when the module-level cache already populated initial state.
    if (cachedCatalog) return;
    let mounted = true;
    loadCatalog()
      .then((loaded) => {
        if (mounted) setCatalog(loaded);
      })
      .catch((failure: unknown) => {
        if (!mounted) return;
        const details = readApiError(failure);
        setError(details.message ?? 'Could not load the request catalog. Try again.');
      });
    return () => {
      mounted = false;
    };
  }, []);

  return {
    catalog,
    routes: catalog?.routes ?? [],
    advisorName: catalog?.advisorName ?? 'the advisor',
    maxResources: catalog?.limits.maxResources ?? 100,
    loading: catalog === null && error === null,
    error,
  };
}
