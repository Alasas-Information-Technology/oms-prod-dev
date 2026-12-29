import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api/axios';
import { SecurityDashboardDto } from '@/lib/types/security.types';

export function useSecurityMonitoring(pollingIntervalMs = 30000) {
    const [summary, setSummary] = useState<SecurityDashboardDto | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchSummary = useCallback(async () => {
        try {
            const response = await api.get<SecurityDashboardDto>('/security/summary');
            setSummary(response.data);
            setError(null);
        } catch (err: unknown) {
            const message =
                typeof err === 'object' &&
                err !== null &&
                'response' in err &&
                typeof (err as { response?: { data?: { message?: string } } }).response?.data?.message === 'string'
                    ? (err as { response: { data: { message: string } } }).response.data.message
                    : err instanceof Error
                        ? err.message
                        : 'Failed to fetch security summary';
            setError(message);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => void fetchSummary(), 0);
        const intervalId = setInterval(fetchSummary, pollingIntervalMs);
        return () => {
            window.clearTimeout(timer);
            clearInterval(intervalId);
        };
    }, [fetchSummary, pollingIntervalMs]);

    return { summary, isLoading, error, refetch: fetchSummary };
}
