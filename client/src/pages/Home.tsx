import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuthStore } from "../stores/auth.store";

export default function Home() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    try {
      setLoading(true);
      await logout();
      navigate("/login", { replace: true });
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
          onClick={handleLogout}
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
