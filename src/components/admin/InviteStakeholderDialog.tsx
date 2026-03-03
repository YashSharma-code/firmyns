import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserPlus, Loader2, Send } from "lucide-react";

const PLATFORM_COMPANY_ID = "00000000-0000-0000-0000-000000000001";

const STAKEHOLDER_ROLES = [
  { value: "incubator_admin", label: "Incubation Centre" },
  { value: "investor", label: "Investor" },
  { value: "funding_reviewer", label: "Funding Agency" },
  { value: "mentor", label: "Mentor" },
];

export default function InviteStakeholderDialog({ onSuccess }: { onSuccess?: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    email: "",
    full_name: "",
    organization_name: "",
    role_type: "incubator_admin",
    notes: "",
  });

  const handleInvite = async () => {
    if (!form.email || !form.full_name || !form.role_type) return;
    setLoading(true);
    try {
      // 1. Send invite email via edge function
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/invite-users`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            emails: [form.email.trim().toLowerCase()],
            company_id: PLATFORM_COMPANY_ID,
            role: form.role_type,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send invite");

      // 2. Create a pre-approved stakeholder registration record
      const userId = data.results?.[0]?.user_id;
      await supabase.from("stakeholder_registrations").insert({
        user_id: userId || "00000000-0000-0000-0000-000000000000",
        email: form.email.trim().toLowerCase(),
        full_name: form.full_name,
        organization_name: form.organization_name || null,
        role_type: form.role_type,
        status: "approved",
        approved_at: new Date().toISOString(),
        notes: form.notes || null,
        invited_by_admin: true,
      } as any);

      // 3. If we got a user_id, also add to company_users
      if (userId) {
        await supabase.from("company_users").upsert({
          company_id: PLATFORM_COMPANY_ID,
          user_id: userId,
          role: form.role_type as any,
          is_active: true,
          approval_status: "approved",
        }, { onConflict: "company_id,user_id" });
      }

      toast({
        title: "Stakeholder invited",
        description: `${form.full_name} has been invited as ${STAKEHOLDER_ROLES.find(r => r.value === form.role_type)?.label}.`,
      });
      setOpen(false);
      setForm({ email: "", full_name: "", organization_name: "", role_type: "incubator_admin", notes: "" });
      onSuccess?.();
    } catch (err: any) {
      toast({ title: "Invite failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2">
          <UserPlus className="h-4 w-4" /> Invite Stakeholder
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite Stakeholder</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label>Full Name *</Label>
            <Input
              value={form.full_name}
              onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
              placeholder="e.g. Rajesh Kumar"
            />
          </div>
          <div className="space-y-2">
            <Label>Email *</Label>
            <Input
              type="email"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              placeholder="stakeholder@org.com"
            />
          </div>
          <div className="space-y-2">
            <Label>Stakeholder Type *</Label>
            <Select value={form.role_type} onValueChange={v => setForm(f => ({ ...f, role_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {STAKEHOLDER_ROLES.map(r => (
                  <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Organization Name</Label>
            <Input
              value={form.organization_name}
              onChange={e => setForm(f => ({ ...f, organization_name: e.target.value }))}
              placeholder="e.g. IIT Bombay Incubation Cell"
            />
          </div>
          <div className="space-y-2">
            <Label>Notes (optional)</Label>
            <Textarea
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Any additional context..."
              rows={2}
            />
          </div>
          <Button
            className="w-full gap-2"
            onClick={handleInvite}
            disabled={loading || !form.email || !form.full_name}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {loading ? "Sending Invite..." : "Send Invite"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
