
import { useState, type SubmitEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { AxiosError } from "axios";

import { useAuthStore } from "../stores/auth.store";
import { loginFormSchema } from "../validators/auth.validator";

interface LocationState {
  message?: string;
}

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const login = useAuthStore((state) => state.login);

  const locationState = location.state as LocationState | null;
  const successMessage = locationState?.message;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (
    event: SubmitEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    setError("");

    const validation = loginFormSchema.safeParse({
      email,
      password,
    });

    if (!validation.success) {
      setError(validation.error.issues[0].message);
      return;
    }

    try {
      setLoading(true);

      await login(validation.data);

      await navigate("/app", { replace: true });
    } catch (err) {
      const apiError = err as AxiosError<{
        message?: string;
      }>;

      setError(
        apiError.response?.data?.message ||
          "Unable to log in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link to="/login" className="brand-logo">
          H<span>.</span>
        </Link>

        <div className="auth-heading">
          <p className="auth-eyebrow">YOUR PEOPLE ARE HERE</p>
          <h1>Welcome back.</h1>
          <p>Pick up where your friendships left off.</p>
        </div>

        {successMessage && (
          <output className="auth-success">
            {successMessage}
          </output>
        )}

        <form
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
          className="auth-form"
        >
          <div className="form-group">
            <label htmlFor="email">Email address</label>

            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>

            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          <p className="auth-footer">
            Didn't receive your verification email?{" "}
            <Link to="/resend-verification">
              Resend it
            </Link>
          </p>

          <div className="auth-footer">
            <Link to="/forgot-password">
              Forgot your password?
            </Link>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account?{" "}
          <Link to="/register">Create one</Link>
        </p>

        <div className="auth-decoration">
          FIND YOUR PEOPLE. MAKE YOUR MOMENTS.
        </div>
      </section>
    </main>
  );
}
