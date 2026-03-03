import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarClock, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { differenceInDays, format, parseISO } from "date-fns";

interface ExpiringDoc {
  id: string;
  file_name: string;
  category: string;
  expiry_date: string;
  notes: string;
}

export default function ExpiryTracker() {
  const { company } = useCompany();
  const [docs, setDocs] = useState<ExpiringDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!company) return;
    const fetchExpiring = async () => {
      const { data } = await supabase
        .from("documents")
        .select("id, file_name, category, notes")
        .eq("company_id", company.id)
        .eq("is_deleted", false)
        .like("notes", "%[expiry:%")
        .order("created_at", { ascending: false })
        .limit(50);

      if (!data) { setLoading(false); return; }

      const parsed: ExpiringDoc[] = data
        .map(d => {
          const match = d.notes?.match(/\[expiry:(\d{4}-\d{2}-\d{2})\]/);
          if (!match) return null;
          return { ...d, expiry_date: match[1], file_name: d.file_name || "Unnamed", category: d.category || "other", notes: d.notes || "" };
        })
        .filter(Boolean) as ExpiringDoc[];

      parsed.sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));
      setDocs(parsed);
      setLoading(false);
    };
    fetchExpiring();
  }, [company]);

  if (loading || docs.length === 0) return null;

  const now = new Date();
  const expired = docs.filter(d => parseISO(d.expiry_date) < now);
  const expiringSoon = docs.filter(d => {
    const days = differenceInDays(parseISO(d.expiry_date), now);
    return days >= 0 && days <= 30;
  });
  const upcoming = docs.filter(d => {
    const days = differenceInDays(parseISO(d.expiry_date), now);
    return days > 30 && days <= 90;
  });

  const getStatusBadge = (expiryDate: string) => {
    const days = differenceInDays(parseISO(expiryDate), now);
    if (days < 0) return <Badge variant="destructive" className="text-[10px]">Expired</Badge>;
    if (days <= 7) return <Badge variant="destructive" className="text-[10px]">Expires in {days}d</Badge>;
    if (days <= 30) return <Badge className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/20">Expires in {days}d</Badge>;
    return <Badge variant="secondary" className="text-[10px]">{days}d remaining</Badge>;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <CalendarClock className="h-4 w-4" />
          Document Expiry Tracker
        </CardTitle>
        <div className="flex gap-2 mt-1">
          {expired.length > 0 && (
            <Badge variant="destructive" className="text-[10px]">
              <AlertTriangle className="h-3 w-3 mr-1" />{expired.length} expired
            </Badge>
          )}
          {expiringSoon.length > 0 && (
            <Badge className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/20">
              <Clock className="h-3 w-3 mr-1" />{expiringSoon.length} expiring soon
            </Badge>
          )}
          {upcoming.length > 0 && (
            <Badge variant="secondary" className="text-[10px]">
              <CheckCircle2 className="h-3 w-3 mr-1" />{upcoming.length} upcoming
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-[300px] overflow-y-auto">
          {docs.slice(0, 15).map(d => (
            <div key={d.id} className="flex items-center gap-3 rounded-lg border p-2.5 text-sm">
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate text-foreground">{d.file_name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {d.category} · Expires {format(parseISO(d.expiry_date), "dd MMM yyyy")}
                </p>
              </div>
              {getStatusBadge(d.expiry_date)}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
