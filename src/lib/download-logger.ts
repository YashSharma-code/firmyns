import { supabase } from "@/integrations/supabase/client";

export async function logDownload(params: {
  companyId: string;
  userId: string;
  entityType: string;
  entityId?: string;
  fileName?: string;
  action?: string;
}) {
  await supabase.from("download_log").insert({
    company_id: params.companyId,
    user_id: params.userId,
    entity_type: params.entityType,
    entity_id: params.entityId || null,
    file_name: params.fileName || null,
    action: params.action || "download",
  });
}
