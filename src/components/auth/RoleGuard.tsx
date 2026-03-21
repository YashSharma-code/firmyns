import { Navigate, Outlet } from "react-router-dom";
import { usePermissions } from "@/lib/permissions";
import { getRoleCategory, RoleCategory } from "@/lib/platform-roles";
import { Loader2 } from "lucide-react";

interface RoleGuardProps {
  allowedCategories: RoleCategory[];
}

/**
 * A route middleware guard that restricts access based on the user's role category.
 * If the user's category is not in the allowed list, they are redirected to the homepage,
 * which dynamically routes them to their corresponding role dashboard.
 */
export default function RoleGuard({ allowedCategories }: RoleGuardProps) {
  const { role, loading } = usePermissions();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading permissions…
      </div>
    );
  }

  const category = getRoleCategory(role);

  if (!allowedCategories.includes(category)) {
    // Redirect unauthorized users to their dashboard home
    return <Navigate to="/" replace />;
  }

  // Render the child routes
  return <Outlet />;
}
