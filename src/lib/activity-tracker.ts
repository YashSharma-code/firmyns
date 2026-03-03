import { supabase } from "@/integrations/supabase/client";

interface TrackActivityParams {
  companyId: string;
  action: "viewed" | "downloaded" | "edited" | "approved" | "created" | "deleted";
  entityType: string;
  entityId?: string;
  entityLabel?: string;
  metadata?: Record<string, any>;
}

export async function trackActivity({
  companyId,
  action,
  entityType,
  entityId,
  entityLabel,
  metadata,
}: TrackActivityParams) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("activity_log").insert({
    company_id: companyId,
    user_id: user.id,
    action,
    entity_type: entityType,
    entity_id: entityId || null,
    entity_label: entityLabel || null,
    metadata: metadata || {},
  });
}
