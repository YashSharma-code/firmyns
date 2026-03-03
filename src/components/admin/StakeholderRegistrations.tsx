import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle, XCircle, UserCheck } from "lucide-react";
import { format } from "date-fns";

const PLATFORM_COMPANY_ID = "00000000-0000-0000-0000-000000000001";

interface Registration {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  organization_name: string | null;
  role_type: string;
  status: string;
  created_at: string;
}

export default function StakeholderRegistrations({ onRefresh }: { onRefresh?: () => void }) {
  const { toast } = useToast();
  const [regs, setRegs] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { data } = await supabase
      .from("stakeholder_registrations")
      .select("*")
      .order("created_at", { ascending: false });
    setRegs((data ?? []) as Registration[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleApprove = async (reg: Registration) => {
    try {
      // Update registration status
      await supabase.from("stakeholder_registrations")
        .update({ status: "approved", approved_at: new Date().toISOString() })
        .eq("id", reg.id);

      // Add to company_users on the platform company with the correct role
      await supabase.from("company_users").upsert({
        company_id: PLATFORM_COMPANY_ID,
        user_id: reg.user_id,
        role: reg.role_type as any,
        is_active: true,
        approval_status: "approved",
      }, { onConflict: "company_id,user_id" });

      // Send approval notification via edge function
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const { data: { session } } = await supabase.auth.getSession();
      fetch(
        `https://${projectId}.supabase.co/functions/v1/notify-stakeholder`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            action: "approved",
            registration_id: reg.id,
            email: reg.email,
            full_name: reg.full_name,
            role_type: reg.role_type,
          }),
        },
      ).catch(() => {}); // fire-and-forget

      toast({ title: "Approved", description: `${reg.full_name} approved as ${reg.role_type.replace("_", " ")}. They will receive login access.` });
      load();
      onRefresh?.();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const handleReject = async (reg: Registration) => {
    await supabase.from("stakeholder_registrations").update({ status: "rejected" }).eq("id", reg.id);

    // Send rejection notification
    const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
    const { data: { session } } = await supabase.auth.getSession();
    fetch(
      `https://${projectId}.supabase.co/functions/v1/notify-stakeholder`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({
          action: "rejected",
          registration_id: reg.id,
          email: reg.email,
          full_name: reg.full_name,
          role_type: reg.role_type,
        }),
      },
    ).catch(() => {});

    toast({ title: "Registration rejected" });
    load();
  };

  const roleLabel = (r: string) => {
    const map: Record<string, string> = {
      incubator_admin: "Incubation Centre",
      investor: "Investor",
      funding_reviewer: "Funding Agency",
      mentor: "Mentor",
    };
    return map[r] || r;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <UserCheck className="h-4 w-4" /> Stakeholder Registrations
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Organization</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {regs.map(r => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.full_name}</TableCell>
                <TableCell className="text-sm">{r.email}</TableCell>
                <TableCell className="text-sm">{r.organization_name || "—"}</TableCell>
                <TableCell><Badge variant="outline">{roleLabel(r.role_type)}</Badge></TableCell>
                <TableCell>
                  <Badge variant={r.status === "approved" ? "default" : r.status === "rejected" ? "destructive" : "outline"} className="capitalize">
                    {r.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {format(new Date(r.created_at), "dd MMM yyyy")}
                </TableCell>
                <TableCell>
                  {r.status === "pending" && (
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" className="text-primary" onClick={() => handleApprove(r)}>
                        <CheckCircle className="h-4 w-4 mr-1" /> Approve
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleReject(r)}>
                        <XCircle className="h-4 w-4 mr-1" /> Reject
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {regs.length === 0 && (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No stakeholder registrations yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
