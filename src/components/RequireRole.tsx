import { Link, Navigate, useLocation } from "react-router-dom";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";
import { getRoleHomePath, type UserRole } from "@/lib/authRoles";

export default function RequireRole({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: React.ReactNode;
}) {
  const { user, role, loading, profileStatus } = useFirebaseAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background px-6">
        <p role="status" className="text-muted-foreground">Checking your account…</p>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  if (profileStatus !== "ready" || !role) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="max-w-md text-center">
          <h1 className="font-display text-xl font-semibold text-foreground">Account role unavailable</h1>
          <p className="mt-2 text-muted-foreground">
            We could not verify your account role, so this dashboard is staying closed.
          </p>
          <Link to="/" className="mt-4 inline-block text-primary underline">
            Return to home
          </Link>
        </div>
      </main>
    );
  }

  if (role !== allowedRole) {
    return <Navigate to={getRoleHomePath(role)} replace />;
  }

  return children;
}