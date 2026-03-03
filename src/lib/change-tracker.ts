import { supabase } from "@/integrations/supabase/client";

/** Log field-level changes for audit trail */
export async function trackChanges(params: {
  companyId: string;
  entityType: string;
  entityId: string;
  changes: { field: string; oldValue: any; newValue: any }[];
  changedBy?: string;
}) {
  const rows = params.changes
    .filter(c => String(c.oldValue ?? "") !== String(c.newValue ?? ""))
    .map(c => ({
      company_id: params.companyId,
      entity_type: params.entityType,
      entity_id: params.entityId,
      field_name: c.field,
      old_value: c.oldValue != null ? String(c.oldValue) : null,
      new_value: c.newValue != null ? String(c.newValue) : null,
      changed_by: params.changedBy || null,
    }));

  if (rows.length > 0) {
    await supabase.from("change_log").insert(rows);
  }
}
