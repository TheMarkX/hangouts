import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuthStore } from "../stores/auth.store";

export default function Home() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogout = async (): Promise<void> => {
    try {
      setLoading(true);
      setError("");

      await logout();
      await navigate("/login", { replace: true });
    } catch {
      setError("Unable to log out. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="home-page">
      <header className="home-header">
        <div className="brand-logo">
          H<span>.</span>
        </div>

        <button
          className="logout-button"
          onClick={() => {
            void handleLogout();
          }}
          disabled={loading}
        >
          {loading ? "Logging out..." : "Log out"}
        </button>
      </header>

      <section className="home-content">
        <p className="auth-eyebrow">WELCOME TO HANGOUTS</p>

        <h1>
          You're in<span>.</span>
        </h1>

        <p>
          Your account is authenticated and your session is active.
        </p>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <div className="user-info">
          <span>LOGGED IN AS</span>
          <strong>{user?.email}</strong>
          <small>Account ID: {user?.id}</small>
        </div>

        <div className="coming-soon">
          PROFILE SETUP COMING NEXT
        </div>
      </section>
    </main>
  );
}
