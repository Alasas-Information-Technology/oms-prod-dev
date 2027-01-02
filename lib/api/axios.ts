import axios from "axios";

const api = axios.create({
    baseURL: "/api",
    withCredentials: true,
});

let isRefreshing = false;

let failedQueue: Array<{
    resolve: (value?: unknown) => void;
    reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown) => {

    failedQueue.forEach(
        promise => {

            if (error) {
                promise.reject(error);
            } else {
                promise.resolve();
            }
        }
    );

    failedQueue = [];
};

api.interceptors.request.use((config) => {
    // Approval work uses the signed-in session, including after a simulator was used.
    if (/^\/approval\/(instances|tasks|subjects|inbox)(\/|\?|$)/.test(config.url ?? "")) return config;
    if (typeof window !== "undefined") {
        const rawPersona = localStorage.getItem("diez_active_persona");
        if (rawPersona) {
            try {
                const p = JSON.parse(rawPersona);
                if (p.userId) config.headers["x-user-id"] = p.userId;
                if (p.email) config.headers["x-email"] = p.email;
                if (p.roles) config.headers["x-roles"] = JSON.stringify(p.roles);
                if (p.permissions) config.headers["x-permissions"] = JSON.stringify(p.permissions);
            } catch {
                // ignore
            }
        }
    }
    return config;
});

api.interceptors.response.use(
    response => response,

    async error => {

        const originalRequest =
            error.config;

        const status =
            error.response?.status;

        const code =
            error.response?.data?.code;

        /**
         * Not an auth error
         */
        if (status === 403 && code === "PASSWORD_CHANGE_REQUIRED" && typeof window !== "undefined" && window.location.pathname !== "/choose-password") {
            window.location.replace("/choose-password");
        }
        if (status !== 401 || originalRequest.url === "/auth/login") {
            return Promise.reject(error);
        }

        /**
         * Never retry refresh endpoint
         */
        if (
            originalRequest.url?.includes("/auth/refresh") ||
            originalRequest.url?.includes("/api/auth/refresh")
        ) {
            return Promise.reject(
                error
            );
        }

        /**
         * Refresh on TOKEN_EXPIRED or any unexplained 401
         * (backend may send a plain 401 with no code if the
         * token expired before the guard could attach a code).
         *
         * Only skip refresh for codes that explicitly signal
         * something other than expiry: session revoked, bad
         * credentials, etc.
         */
        const NON_REFRESH_CODES = new Set([
            "INVALID_CREDENTIALS",
            "SESSION_REVOKED",
            "REFRESH_TOKEN_REPLAY",
            "ACCOUNT_LOCKED",
            "ACCOUNT_INACTIVE",
        ]);

        if (code && NON_REFRESH_CODES.has(code)) {
            if (
                typeof window !== "undefined" &&
                window.location.pathname !== "/login" &&
                window.location.pathname !== "/" &&
                !window.location.pathname.startsWith("/app/test-detail") &&
                !window.location.pathname.startsWith("/intake/") &&
                !document.cookie.includes("devBypass=1")
            ) {
                window.location.href = "/login";
            }
            return Promise.reject(error);
        }



        /**
         * Prevent infinite loops
         */
        if (
            originalRequest._retryCount &&
            originalRequest._retryCount >= 1
        ) {

            return Promise.reject(
                error
            );
        }

        /**
         * Refresh already running
         */
        if (isRefreshing) {

            return new Promise(
                (
                    resolve,
                    reject
                ) => {

                    failedQueue.push({
                        resolve,
                        reject,
                    });
                }
            )
                .then(() => {
                    return api(
                        originalRequest
                    );
                })
                .catch(err => {
                    return Promise.reject(
                        err
                    );
                });
        }

        originalRequest._retryCount =
            (
                originalRequest
                    ._retryCount || 0
            ) + 1;

        isRefreshing = true;

        try {

            await axios.post(
                "/api/auth/refresh",
                {},
                {
                    withCredentials:
                        true,
                }
            );

            processQueue(null);

            return api(
                originalRequest
            );

        } catch (refreshError) {

            processQueue(
                refreshError
            );

            /**
             * Refresh failed
             *
             * 401
             * Refresh token expired
             *
             * 403
             * Replay detection
             *
             * 409
             * Session revoked
             */

            if (
                typeof window !==
                "undefined" &&
                window.location.pathname !==
                "/login" &&
                window.location.pathname !==
                "/" &&
                !window.location.pathname.startsWith("/app/test-detail") &&
                !window.location.pathname.startsWith("/intake/") &&
                !document.cookie.includes("devBypass=1")
            ) {

                window.location.href =
                    "/login";
            }

            return Promise.reject(
                refreshError
            );

        } finally {

            isRefreshing = false;
        }
    }
);


export default api;