import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api/axios';
import { SecuritySettingsResponseDto, UpdateSecuritySettingsDto } from '@/lib/types/security-settings.types';

export function useSecuritySettings() {
    const [settings, setSettings] = useState<SecuritySettingsResponseDto | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchSettings = useCallback(async () => {
        try {
            setIsLoading(true);
            const response = await api.get<SecuritySettingsResponseDto>('/security/settings');
            setSettings(response.data);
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
                        : 'Failed to fetch security settings';
            setError(message);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => void fetchSettings(), 0);
        return () => window.clearTimeout(timer);
    }, [fetchSettings]);

    const updateSettings = async (data: UpdateSecuritySettingsDto) => {
        try {
            setIsSaving(true);
            await api.put('/security/settings', data);
            setSettings(data);
            setError(null);
            return true;
        } catch (err: unknown) {
            const errorMsg =
                typeof err === 'object' &&
                err !== null &&
                'response' in err &&
                typeof (err as { response?: { data?: { message?: string } } }).response?.data?.message === 'string'
                    ? (err as { response: { data: { message: string } } }).response.data.message
                    : err instanceof Error
                        ? err.message
                        : 'Failed to update security settings';
            setError(errorMsg);
            throw new Error(errorMsg);
        } finally {
            setIsSaving(false);
        }
    };

    return { settings, isLoading, isSaving, error, updateSettings, refetch: fetchSettings };
}
