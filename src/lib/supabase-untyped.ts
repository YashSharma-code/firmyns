/**
 * Type-safe wrapper for querying Supabase tables that are not yet
 * included in the auto-generated Database types.
 *
 * Usage:
 *   const { data } = await untypedFrom("reimbursements").select("*").eq("company_id", id);
 *
 * This replaces scattered `(supabase as any).from(...)` casts with
 * a single, auditable helper.
 */
import { supabase } from "@/integrations/supabase/client";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type UntypedQueryBuilder = ReturnType<typeof supabase.from>;

export function untypedFrom(table: string): UntypedQueryBuilder {
  // Cast is intentional: these tables exist in the DB but not in the generated types
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (supabase as any).from(table);
}
