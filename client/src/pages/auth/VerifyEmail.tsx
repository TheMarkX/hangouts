import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../services/api";
import { getApiErrorMessage } from "../../utils/api-error";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async () => {
    if (!token) {
      setError("Verification token is missing.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await api.post("/auth/verify-email", { token });

      setVerified(true);
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Verification failed. Your link may have expired."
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

        <div className="auth-icon">
          {verified ? "✓" : "✉"}
        </div>

        {verified ? (
          <>
            <h1>Email Verified!</h1>

            <p>
              Your email address has been successfully verified.
              Welcome to Hangouts!
            </p>

            <Link to="/login" className="auth-button">
              Continue to Login
            </Link>
          </>
        ) : (
          <>
            <h1>Verify Your Email</h1>

            <p>
              One final step before joining Hangouts.
              Confirm your email address to activate your account.
            </p>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <button
              className="auth-button"
              onClick={handleVerify}
              disabled={loading || !token}
            >
              {loading ? "Verifying..." : "Verify My Email"}
            </button>

            <p className="auth-footer">
              Didn't receive an email?{" "}
              <Link to="/resend-verification">
                Resend verification
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
