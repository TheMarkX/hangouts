import axios, {
  type InternalAxiosRequestConfig,
} from "axios";

const API_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

type RetriableRequest = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

let csrfPromise: Promise<string> | null = null;
let refreshPromise: Promise<boolean> | null = null;

async function getCsrfToken(): Promise<string> {
  csrfPromise ??= api
    .get("/auth/csrf")
    .then(response => response.data.data.csrfToken as string)
    .finally(() => {
      csrfPromise = null;
    });

  return csrfPromise;
}

api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const method = config.method?.toUpperCase();

    if (method && !["GET", "HEAD", "OPTIONS"].includes(method)) {
      const token = await getCsrfToken();
      config.headers.set("X-CSRF-Token", token);
    }

    return config;
  }
);

api.interceptors.response.use(
  response => response,

  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      throw error;
    }

    const originalRequest = error.config as
      | RetriableRequest
      | undefined;

    if (
      !originalRequest ||
      error.response?.status !== 401 ||
      originalRequest._retry
    ) {
      throw error;
    }

    const url = originalRequest.url ?? "";

    const excluded = [
      "/auth/login",
      "/auth/register",
      "/auth/logout",
      "/auth/refresh",
      "/auth/forgot-password",
      "/auth/reset-password",
      "/auth/verify-email",
      "/auth/resend-verification",
    ];

    if (excluded.some(endpoint => url.includes(endpoint))) {
      throw error;
    }

    originalRequest._retry = true;

    try {
      refreshPromise ??= api
        .post("/auth/refresh")
        .then(() => true)
        .catch(() => false)
        .finally(() => {
          refreshPromise = null;
        });

      const refreshed = await refreshPromise;

      if (!refreshed) {
        window.dispatchEvent(
          new Event("hangouts:auth-expired")
        );

        throw error;
      }

      return await api(originalRequest);
    } catch (refreshError: unknown) {
      window.dispatchEvent(
        new Event("hangouts:auth-expired")
      );

      throw refreshError;
    }
  }
);
