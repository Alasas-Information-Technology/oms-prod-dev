import api from './axios';
import {
    SecurityDashboardDto,
    SecuritySummaryDto,
    SecurityEventDto,
    FailedLoginAttemptDto,
    FailedLoginsChartDto,
    SecurityEventsByTypeDto,
    SessionsByDeviceDto,
    SessionsByRoleDto,
    LoginTrendDto,
    ReplayEventsDto,
    LockedAccountsDto,
    SessionsCreatedPerDayDto
} from '../types/security.types';

export interface SecurityChartsPayload {
    failedLogins?: FailedLoginsChartDto[];
    securityEventsByType?: SecurityEventsByTypeDto[];
    sessionsByDevice?: SessionsByDeviceDto[];
    sessionsByRole?: SessionsByRoleDto[];
    loginTrend?: LoginTrendDto[];
    replayEvents?: ReplayEventsDto[];
    lockedAccounts?: LockedAccountsDto[];
    sessionsCreatedPerDay?: SessionsCreatedPerDayDto[];
}

export const securityApi = {
    getDashboard: async (): Promise<SecurityDashboardDto> => {
        const response = await api.get('/security/dashboard');
        return response.data;
    },

    getSummary: async (): Promise<SecuritySummaryDto> => {
        const response = await api.get('/security/summary');
        return response.data;
    },

    getEvents: async (page: number = 1, pageSize: number = 25): Promise<SecurityEventDto[]> => {
        const response = await api.get('/security/events', {
            params: { page, pageSize }
        });
        return response.data.items ?? response.data;
    },

    getFailedLogins: async (page: number = 1, pageSize: number = 25): Promise<FailedLoginAttemptDto[]> => {
        const response = await api.get('/security/failed-logins', {
            params: { page, pageSize }
        });
        return response.data.items ?? response.data;
    },

    getUserSummary: async (): Promise<SecuritySummaryDto> => {
        const response = await api.get('/security/user-summary');
        return response.data;
    },

    getCharts: async (): Promise<SecurityChartsPayload> => {
        const [
            failedLogins,
            securityEventsByType,
            sessionsByDevice,
            sessionsByRole,
            loginTrend,
            replayEvents,
            lockedAccounts,
            sessionsCreatedPerDay,
        ] = await Promise.allSettled([
            api.get<FailedLoginsChartDto[]>('/security/charts/failed-logins'),
            api.get<SecurityEventsByTypeDto[]>('/security/charts/security-events-by-type'),
            api.get<SessionsByDeviceDto[]>('/security/charts/sessions-by-device'),
            api.get<SessionsByRoleDto[]>('/security/charts/sessions-by-role'),
            api.get<LoginTrendDto[]>('/security/charts/login-trend'),
            api.get<ReplayEventsDto[]>('/security/charts/replay-events'),
            api.get<LockedAccountsDto[]>('/security/charts/locked-accounts'),
            api.get<SessionsCreatedPerDayDto[]>('/security/charts/sessions-created-per-day'),
        ]);

        return {
            ...(failedLogins.status === 'fulfilled' ? { failedLogins: failedLogins.value.data } : {}),
            ...(securityEventsByType.status === 'fulfilled' ? { securityEventsByType: securityEventsByType.value.data } : {}),
            ...(sessionsByDevice.status === 'fulfilled' ? { sessionsByDevice: sessionsByDevice.value.data } : {}),
            ...(sessionsByRole.status === 'fulfilled' ? { sessionsByRole: sessionsByRole.value.data } : {}),
            ...(loginTrend.status === 'fulfilled' ? { loginTrend: loginTrend.value.data } : {}),
            ...(replayEvents.status === 'fulfilled' ? { replayEvents: replayEvents.value.data } : {}),
            ...(lockedAccounts.status === 'fulfilled' ? { lockedAccounts: lockedAccounts.value.data } : {}),
            ...(sessionsCreatedPerDay.status === 'fulfilled' ? { sessionsCreatedPerDay: sessionsCreatedPerDay.value.data } : {}),
        };
    },

    revokeUserSession: async (userId: string, sessionId: string): Promise<{ success: boolean; message?: string }> => {
        const response = await api.delete(
            `/security/users/${encodeURIComponent(userId)}/sessions/${encodeURIComponent(sessionId)}`
        );
        return response.data;
    }
};
