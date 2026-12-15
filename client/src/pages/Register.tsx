
import { useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { AxiosError } from "axios";

import { useAuthStore } from "../stores/auth.store";
import { registerFormSchema } from "../validators/auth.validator";

export default function Register() {
  const navigate = useNavigate();

  const register = useAuthStore((state) => state.register);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (
    event: SubmitEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    setError("");

    const validation = registerFormSchema.safeParse({
      email,
      password,
      confirmPassword,
    });

    if (!validation.success) {
      setError(validation.error.issues[0].message);
      return;
    }

    try {
      setLoading(true);

      await register(validation.data);

      // Registration requires email verification.
      // The user is not authenticated yet.
      await navigate("/login", {
        replace: true,
        state: {
          message:
            "Registration submitted! Check your email for a verification link before signing in.",
        },
      });
    } catch (err) {
      const apiError = err as AxiosError<{
        message?: string;
      }>;

      setError(
        apiError.response?.data?.message ||
          "Unable to create your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link to="/register" className="brand-logo">
          H<span>.</span>
        </Link>

        <div className="auth-heading">
          <p className="auth-eyebrow">
            YOUR STORY STARTS HERE
          </p>

          <h1>Find your people.</h1>

          <p>
            Create your Hangouts account and meet someone new.
          </p>
        </div>

        <form
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
          className="auth-form"
        >
          <div className="form-group">
            <label htmlFor="email">
              Email address
            </label>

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
            <label htmlFor="password">
              Password
            </label>

            <input
              id="password"
              type="password"
              placeholder="Create a password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <small>
              Minimum 12 characters, including uppercase,
              lowercase and a number.
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">
              Confirm password
            </label>

            <input
              id="confirmPassword"
              type="password"
              placeholder="Enter your password again"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              required
            />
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
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account?{" "}
          <Link to="/login">Log in</Link>
        </p>

        <div className="auth-decoration">
          GOOD PEOPLE. GOOD TIMES. HANGOUTS.
        </div>
      </section>
    </main>
  );
}
