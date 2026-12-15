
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
        // Restore authentication using the HTTP-only refresh cookie.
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
    // Registration only creates the account and sends
    // an email verification link.
    await api.post("/auth/register", {
      email: credentials.email,
      password: credentials.password,
    });

    // Do not authenticate the user here.
    // Email verification is required before login.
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

// Synchronize authentication state when refresh fails.
if (typeof window !== "undefined") {
  window.addEventListener("hangouts:auth-expired", () => {
    useAuthStore.getState().setUnauthenticated();
  });
}
