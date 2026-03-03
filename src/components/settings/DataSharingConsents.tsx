import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Shield, UserPlus, XCircle } from "lucide-react";
import { format } from "date-fns";

const SHAREABLE_MODULES = [
  { id: "finance", label: "Finance & Money" },
  { id: "compliance", label: "Compliance" },
  { id: "milestones", label: "Milestones & Projects" },
  { id: "documents", label: "Documents" },
  { id: "ownership", label: "Ownership & Cap Table" },
  { id: "payroll", label: "People & Payroll" },
  { id: "governance", label: "Governance" },
];

const ROLE_TYPES = [
  { value: "super_admin", label: "Platform Admin" },
  { value: "incubator_admin", label: "Incubation Centre" },
  { value: "investor", label: "Investor" },
  { value: "funding_reviewer", label: "Funding Agency" },
];

interface Consent {
  id: string;
  granted_to_user_id: string;
  granted_to_role_type: string;
  module: string;
  can_view: boolean;
  can_export: boolean;
  is_active: boolean;
  granted_at: string;
}

export default function DataSharingConsents() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [consents, setConsents] = useState<Consent[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [newConsent, setNewConsent] = useState({ email: "", role_type: "incubator_admin", modules: [] as string[] });

  const loadConsents = async () => {
    if (!company) return;
    const { data } = await supabase
      .from("data_sharing_consents")
      .select("*")
      .eq("company_id", company.id)
      .eq("is_active", true);
    setConsents((data ?? []) as Consent[]);
    setLoading(false);
  };

  useEffect(() => { loadConsents(); }, [company]);

  const toggleModule = (mod: string) => {
    setNewConsent(prev => ({
      ...prev,
      modules: prev.modules.includes(mod) ? prev.modules.filter(m => m !== mod) : [...prev.modules, mod],
    }));
  };

  const handleGrant = async () => {
    if (!company || !user || !newConsent.email || newConsent.modules.length === 0) return;
    try {
      // We'll use the email as a placeholder — in production, resolve to user_id
      const inserts = newConsent.modules.map(mod => ({
        company_id: company.id,
        granted_to_user_id: "00000000-0000-0000-0000-000000000000", // placeholder
        granted_to_role_type: newConsent.role_type,
        module: mod,
        can_view: true,
        can_export: false,
        granted_by: user.id,
      }));

      const { error } = await supabase.from("data_sharing_consents").insert(inserts);
      if (error) throw error;
      toast({ title: "Consent granted", description: `Shared ${newConsent.modules.length} module(s) with ${newConsent.role_type.replace("_", " ")}` });
      setAddOpen(false);
      setNewConsent({ email: "", role_type: "incubator_admin", modules: [] });
      loadConsents();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const revokeConsent = async (id: string) => {
    await supabase.from("data_sharing_consents").update({ is_active: false, revoked_at: new Date().toISOString() }).eq("id", id);
    toast({ title: "Consent revoked" });
    loadConsents();
  };

  // Group consents by role type
  const grouped = consents.reduce<Record<string, Consent[]>>((acc, c) => {
    const key = c.granted_to_role_type;
    if (!acc[key]) acc[key] = [];
    acc[key].push(c);
    return acc;
  }, {});

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-4 w-4" /> Data Sharing Consents
            </CardTitle>
            <CardDescription>Control which modules external stakeholders can access</CardDescription>
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline"><UserPlus className="h-4 w-4 mr-1" /> Grant Access</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Grant Data Access</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>Stakeholder Type</Label>
                  <Select value={newConsent.role_type} onValueChange={v => setNewConsent(p => ({ ...p, role_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ROLE_TYPES.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Email (optional — for specific user)</Label>
                  <Input type="email" value={newConsent.email} onChange={e => setNewConsent(p => ({ ...p, email: e.target.value }))} placeholder="stakeholder@org.com" />
                </div>
                <div className="space-y-2">
                  <Label>Modules to Share</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {SHAREABLE_MODULES.map(mod => (
                      <label key={mod.id} className="flex items-center gap-2 rounded-lg border border-input px-3 py-2 cursor-pointer hover:bg-accent/5">
                        <Switch
                          checked={newConsent.modules.includes(mod.id)}
                          onCheckedChange={() => toggleModule(mod.id)}
                        />
                        <span className="text-sm">{mod.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <Button className="w-full" onClick={handleGrant} disabled={newConsent.modules.length === 0}>
                  Grant Access to {newConsent.modules.length} Module(s)
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {Object.keys(grouped).length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No data sharing consents granted yet. Your data is private.</p>
        ) : (
          <div className="space-y-4">
            {Object.entries(grouped).map(([roleType, items]) => (
              <div key={roleType}>
                <h4 className="text-sm font-medium capitalize mb-2">{roleType.replace(/_/g, " ")}</h4>
                <div className="flex flex-wrap gap-2">
                  {items.map(c => (
                    <Badge key={c.id} variant="secondary" className="gap-1 pl-2">
                      {SHAREABLE_MODULES.find(m => m.id === c.module)?.label || c.module}
                      {c.can_export && <span className="text-xs text-muted-foreground">(+export)</span>}
                      <button onClick={() => revokeConsent(c.id)} className="hover:text-destructive ml-1">
                        <XCircle className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
