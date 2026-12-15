import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
import { getApiErrorMessage } from "../../utils/api-error";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (
    e: React.SubmitEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");

      await api.post("/auth/forgot-password", { email });

      setSubmitted(true);
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Unable to process your request. Try again later."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          HANGOUTS<span>.</span>
        </div>

        <div className="auth-icon">🔒</div>

        <h1>Forgot Password?</h1>

        {submitted ? (
          <>
            <p>
              If an account exists with that email address,
              password reset instructions will be sent.
              Check your inbox.
            </p>

            <Link to="/login" className="auth-button">
              Back to Login
            </Link>
          </>
        ) : (
          <>
            <p>
              It happens. Enter your registered email address
              and we'll send you a password-reset link.
            </p>

            <form onSubmit={handleSubmit}>
              <label htmlFor="forgot-email">
                Email Address
              </label>

              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
                maxLength={254}
              />

              {error && (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              )}

              <button
                className="auth-button"
                type="submit"
                disabled={loading}
              >
                {loading ? "Sending..." : "Send Reset Link"}
              </button>
            </form>
          </>
        )}

        <p className="auth-footer">
          Remembered your password?{" "}
          <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}
