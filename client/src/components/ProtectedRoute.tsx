import { Navigate, Outlet } from "react-router-dom";

import { useAuthStore } from "../stores/auth.store";

export default function ProtectedRoute() {
  const status = useAuthStore((state) => state.status);

  if (status === "loading") {
    return (
      <div className="auth-loading">
        <div className="loading-spinner" />
        <p>Getting things ready...</p>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
