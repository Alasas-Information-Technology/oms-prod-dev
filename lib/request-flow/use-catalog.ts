/**
 * Hook to fetch and access the Contract Routes catalog and general settings
 */

import { useState, useEffect } from 'react';
import { getCatalog, getSettings } from './api';
import { ContractRoute, RequestQuestion, SettingItem } from './types';

let cachedCatalog: { routes: ContractRoute[]; questions: RequestQuestion[] } | null = null;
let cachedSettings: Record<string, string> | null = null;

export function useCatalog() {
  const [routes, setRoutes] = useState<ContractRoute[]>(cachedCatalog?.routes || []);
  const [questions, setQuestions] = useState<RequestQuestion[]>(cachedCatalog?.questions || []);
  const [settings, setSettings] = useState<Record<string, string>>(cachedSettings || {});
  const [hasWizardQuestions, setHasWizardQuestions] = useState(Array.isArray(cachedCatalog?.questions));
  const [loading, setLoading] = useState<boolean>(!cachedCatalog);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadData() {
      try {
        const [catData, setData] = await Promise.all([
          cachedCatalog ? Promise.resolve(cachedCatalog) : getCatalog(),
          cachedSettings ? Promise.resolve(null) : getSettings().catch(() => null),
        ]);

        if (!mounted) return;

        if (catData) {
          cachedCatalog = catData;
          setRoutes(catData.routes);
          setHasWizardQuestions(Array.isArray(catData.questions));
          setQuestions(Array.isArray(catData.questions) ? catData.questions : []);
        }

        if (setData) {
          const flatMap: Record<string, string> = {};
          if (setData.groups) {
            Object.values(setData.groups).forEach((items?: SettingItem[]) => {
              items?.forEach((item) => {
                flatMap[item.key] = item.value;
              });
            });
          }
          cachedSettings = flatMap;
          setSettings(flatMap);
        }
      } catch (err: any) {
        if (!mounted) return;
        setError(err.message || 'Failed to load request catalog');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadData();

    return () => {
      mounted = false;
    };
  }, []);

  const advisorName = settings.advisor_display_name || 'FLEXIS';
  const maxResources = Number(settings.max_resources || 100);

  return {
    routes,
    questions,
    hasWizardQuestions,
    settings,
    advisorName,
    maxResources,
    loading,
    error,
  };
}

