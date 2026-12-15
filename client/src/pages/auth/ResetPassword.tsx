import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../services/api";
import { getApiErrorMessage } from "../../utils/api-error";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (
    e: React.SubmitEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Password reset token is missing.");
      return;
    }

    if (password.length < 12 || password.length > 128) {
      setError("Password must be between 12 and 128 characters.");
      return;
    }

    if (
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setError(
        "Password must contain uppercase, lowercase and numeric characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await api.post("/auth/reset-password", {
        token,
        password,
      });

      setCompleted(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Password reset failed. Your link may have expired."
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

        <div className="auth-icon">🔐</div>

        {completed ? (
          <>
            <h1>Password Updated!</h1>

            <p>
              Your password has been successfully changed.
              All existing sessions have been revoked.
              Sign in again using your new password.
            </p>

            <Link to="/login" className="auth-button">
              Continue to Login
            </Link>
          </>
        ) : (
          <>
            <h1>Reset Password</h1>

            <p>
              Create a new password for your Hangouts account.
            </p>

            {!token && (
              <div className="auth-error" role="alert">
                Reset token is missing. Please request a new link.
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <label htmlFor="new-password">
                New Password
              </label>

              <input
                id="new-password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
              />

              <label htmlFor="confirm-password">
                Confirm New Password
              </label>

              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
              />

              <p className="password-hint">
                At least 12 characters, including uppercase,
                lowercase and a number.
              </p>

              {error && (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="auth-button"
                disabled={loading || !token}
              >
                {loading ? "Updating..." : "Update Password"}
              </button>
            </form>
          </>
        )}

        <p className="auth-footer">
          <Link to="/login">Back to Login</Link>
        </p>
      </div>
    </div>
  );
}
