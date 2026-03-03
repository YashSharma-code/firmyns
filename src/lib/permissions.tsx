import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";
import { useCompany } from "./company-context";

interface Permission {
  module: string;
  can_read: boolean;
  can_create: boolean;
  can_approve: boolean;
  can_export: boolean;
}

interface ModuleOverride {
  module: string;
  can_read: boolean | null;
  can_create: boolean | null;
  can_approve: boolean | null;
  can_export: boolean | null;
}

interface ScopedAccess {
  scope_type: string;
  scope_value: string;
}

interface PermissionsContextType {
  role: string | null;
  approvalStatus: string | null;
  permissions: Permission[];
  overrides: ModuleOverride[];
  scopes: ScopedAccess[];
  loading: boolean;
  can: (module: string, action?: "read" | "create" | "approve" | "export") => boolean;
  hasScope: (scopeType: string, scopeValue: string) => boolean;
  isScopeLimited: boolean;
  isPendingApproval: boolean;
}

const PermissionsContext = createContext<PermissionsContextType>({
  role: null,
  approvalStatus: null,
  permissions: [],
  overrides: [],
  scopes: [],
  loading: true,
  can: () => true,
  hasScope: () => true,
  isScopeLimited: false,
  isPendingApproval: false,
});

export const usePermissions = () => useContext(PermissionsContext);

export function PermissionsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { company } = useCompany();
  const [role, setRole] = useState<string | null>(null);
  const [approvalStatus, setApprovalStatus] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [overrides, setOverrides] = useState<ModuleOverride[]>([]);
  const [scopes, setScopes] = useState<ScopedAccess[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !company) { setLoading(false); return; }
    const load = async () => {
      const [cuRes, scopeRes, overrideRes] = await Promise.all([
        supabase
          .from("company_users")
          .select("role, approval_status")
          .eq("company_id", company.id)
          .eq("user_id", user.id)
          .eq("is_active", true)
          .single(),
        supabase
          .from("scoped_access")
          .select("scope_type, scope_value")
          .eq("company_id", company.id)
          .eq("user_id", user.id),
        supabase
          .from("user_module_overrides")
          .select("module, can_read, can_create, can_approve, can_export")
          .eq("company_id", company.id)
          .eq("user_id", user.id),
      ]);

      const userRole = cuRes.data?.role ?? "viewer";
      const status = (cuRes.data as any)?.approval_status ?? "approved";
      setRole(userRole);
      setApprovalStatus(status);
      setScopes((scopeRes.data ?? []) as ScopedAccess[]);
      setOverrides((overrideRes.data ?? []) as ModuleOverride[]);

      const { data: perms } = await supabase
        .from("module_permissions")
        .select("module, can_read, can_create, can_approve, can_export")
        .eq("role", userRole);
      setPermissions((perms ?? []) as Permission[]);
      setLoading(false);
    };
    load();
  }, [user, company]);

  const can = useCallback((module: string, action: "read" | "create" | "approve" | "export" = "read") => {
    if (approvalStatus !== "approved") return false;
    if (role === "admin" || role === "founder" || role === "super_admin") return true;
    
    // Check for per-user override first
    const override = overrides.find(o => o.module === module);
    if (override) {
      const overrideVal = action === "read" ? override.can_read
        : action === "create" ? override.can_create
        : action === "approve" ? override.can_approve
        : override.can_export;
      if (overrideVal !== null) return overrideVal;
    }
    
    // Fall back to base role permission
    const perm = permissions.find(p => p.module === module);
    if (!perm) return false;
    switch (action) {
      case "read": return perm.can_read;
      case "create": return perm.can_create;
      case "approve": return perm.can_approve;
      case "export": return perm.can_export;
      default: return perm.can_read;
    }
  }, [role, permissions, overrides, approvalStatus]);

  const hasScope = useCallback((scopeType: string, scopeValue: string) => {
    if (role === "admin" || role === "founder") return true;
    if (scopes.length === 0) return true;
    return scopes.some(s => s.scope_type === scopeType && s.scope_value === scopeValue);
  }, [role, scopes]);

  const isScopeLimited = scopes.length > 0 && role !== "admin" && role !== "founder";
  const isPendingApproval = approvalStatus === "pending";

  return (
    <PermissionsContext.Provider value={{ role, approvalStatus, permissions, overrides, scopes, loading, can, hasScope, isScopeLimited, isPendingApproval }}>
      {children}
    </PermissionsContext.Provider>
  );
}
