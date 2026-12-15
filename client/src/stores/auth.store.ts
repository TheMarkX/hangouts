
import { create } from "zustand";

import { api } from "../services/api";

import type {
  User,
  AuthStatus,
  AuthResponse,
  LoginCredentials,
  RegisterCredentials,
} from "../types/auth";

interface AuthState {
  user: User | null;
  status: AuthStatus;
  initialized: boolean;

  initialize: () => Promise<void>;

  login: (
    credentials: LoginCredentials
  ) => Promise<void>;

  register: (
    credentials: RegisterCredentials
  ) => Promise<void>;

  logout: () => Promise<void>;

  setUnauthenticated: () => void;
}

let initializationPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: "loading",
  initialized: false,

  initialize: async () => {
    if (initializationPromise) {
      return initializationPromise;
    }

    initializationPromise = (async () => {
      try {
        // Attempt to restore the session using the
        // HTTP-only refresh cookie.
        const response = await api.post<AuthResponse>(
          "/auth/refresh"
        );

        set({
          user: response.data.data.user,
          status: "authenticated",
          initialized: true,
        });
      } catch {
        set({
          user: null,
          status: "unauthenticated",
          initialized: true,
        });
      } finally {
        initializationPromise = null;
      }
    })();

    return initializationPromise;
  },

  login: async (credentials) => {
    const response = await api.post<AuthResponse>(
      "/auth/login",
      credentials
    );

    set({
      user: response.data.data.user,
      status: "authenticated",
      initialized: true,
    });
  },

  register: async (credentials) => {
    const response = await api.post<AuthResponse>(
      "/auth/register",
      {
        email: credentials.email,
        password: credentials.password,
      }
    );

    set({
      user: response.data.data.user,
      status: "authenticated",
      initialized: true,
    });
  },

  logout: async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      set({
        user: null,
        status: "unauthenticated",
        initialized: true,
      });
    }
  },

  setUnauthenticated: () => {
    set({
      user: null,
      status: "unauthenticated",
      initialized: true,
    });
  },
}));

// Automatically update authentication state when
// the API client cannot restore an expired session.
if (typeof window !== "undefined") {
  window.addEventListener(
    "hangouts:auth-expired",
    () => {
      useAuthStore.getState().setUnauthenticated();
    }
  );
}
