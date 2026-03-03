import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Plus, MapPin, Edit2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import EmptyState from "@/components/shared/EmptyState";

const LOCATION_TYPES = [
  { value: "registered_office", label: "Registered Office" },
  { value: "corporate_office", label: "Corporate Office" },
  { value: "branch_office", label: "Branch Office" },
  { value: "factory", label: "Factory / Plant" },
  { value: "warehouse", label: "Warehouse / Godown" },
  { value: "retail_outlet", label: "Retail Outlet" },
  { value: "project_site", label: "Project Site" },
];

const INDIAN_STATES = [
  { name: "Andhra Pradesh", code: "37" }, { name: "Arunachal Pradesh", code: "12" },
  { name: "Assam", code: "18" }, { name: "Bihar", code: "10" },
  { name: "Chhattisgarh", code: "22" }, { name: "Goa", code: "30" },
  { name: "Gujarat", code: "24" }, { name: "Haryana", code: "06" },
  { name: "Himachal Pradesh", code: "02" }, { name: "Jharkhand", code: "20" },
  { name: "Karnataka", code: "29" }, { name: "Kerala", code: "32" },
  { name: "Madhya Pradesh", code: "23" }, { name: "Maharashtra", code: "27" },
  { name: "Manipur", code: "14" }, { name: "Meghalaya", code: "17" },
  { name: "Mizoram", code: "15" }, { name: "Nagaland", code: "13" },
  { name: "Odisha", code: "21" }, { name: "Punjab", code: "03" },
  { name: "Rajasthan", code: "08" }, { name: "Sikkim", code: "11" },
  { name: "Tamil Nadu", code: "33" }, { name: "Telangana", code: "36" },
  { name: "Tripura", code: "16" }, { name: "Uttar Pradesh", code: "09" },
  { name: "Uttarakhand", code: "05" }, { name: "West Bengal", code: "19" },
  { name: "Delhi", code: "07" }, { name: "Jammu & Kashmir", code: "01" },
  { name: "Ladakh", code: "38" }, { name: "Puducherry", code: "34" },
];

const emptyForm = {
  location_name: "", location_type: "branch_office", full_address: "", state: "", state_code: "",
  contact_person: "", contact_email: "", contact_phone: "", is_primary_registered: false,
  gstin: "", gst_registration_type: "", gst_registration_date: "", gst_jurisdiction: "",
  gst_username: "", gst_filing_frequency: "monthly",
};

export default function BusinessLocationsTab() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [locations, setLocations] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [hasGst, setHasGst] = useState(false);

  const fetchLocations = async () => {
    if (!company) return;
    const { data } = await supabase.from("business_locations").select("*")
      .eq("company_id", company.id).order("created_at");
    setLocations(data ?? []);
  };

  useEffect(() => { fetchLocations(); }, [company]);

  const handleStateChange = (stateName: string) => {
    const st = INDIAN_STATES.find(s => s.name === stateName);
    setForm(f => ({ ...f, state: stateName, state_code: st?.code || "" }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const payload: any = {
      company_id: company.id,
      location_name: form.location_name,
      location_type: form.location_type,
      full_address: form.full_address || null,
      state: form.state || null,
      state_code: form.state_code || null,
      contact_person: form.contact_person || null,
      contact_email: form.contact_email || null,
      contact_phone: form.contact_phone || null,
      is_primary_registered: form.is_primary_registered,
    };
    if (hasGst && form.gstin) {
      payload.gstin = form.gstin;
      payload.gst_registration_type = form.gst_registration_type || null;
      payload.gst_registration_date = form.gst_registration_date || null;
      payload.gst_jurisdiction = form.gst_jurisdiction || null;
      payload.gst_username = form.gst_username || null;
      payload.gst_filing_frequency = form.gst_filing_frequency || "monthly";
    }
    const { error } = await supabase.from("business_locations").insert(payload);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Location added" });
    setForm({ ...emptyForm });
    setHasGst(false);
    setOpen(false);
    fetchLocations();
  };

  const gstLocations = locations.filter(l => l.gstin);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-foreground">Business Locations ({locations.length})</h3>
          <p className="text-xs text-muted-foreground">GST Registrations: {gstLocations.length}</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Location</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Add Business Location</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Location Name *</Label>
                  <Input value={form.location_name} onChange={e => setForm(f => ({ ...f, location_name: e.target.value }))} required placeholder="e.g. Mumbai Office" />
                </div>
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={form.location_type} onValueChange={v => setForm(f => ({ ...f, location_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{LOCATION_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Full Address</Label>
                <Input value={form.full_address} onChange={e => setForm(f => ({ ...f, full_address: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>State</Label>
                  <Select value={form.state} onValueChange={handleStateChange}>
                    <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                    <SelectContent>{INDIAN_STATES.map(s => <SelectItem key={s.name} value={s.name}>{s.name} ({s.code})</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>State Code</Label>
                  <Input value={form.state_code} readOnly className="bg-muted" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>Contact Person</Label><Input value={form.contact_person} onChange={e => setForm(f => ({ ...f, contact_person: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.contact_email} onChange={e => setForm(f => ({ ...f, contact_email: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Phone</Label><Input value={form.contact_phone} onChange={e => setForm(f => ({ ...f, contact_phone: e.target.value }))} /></div>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={form.is_primary_registered} onCheckedChange={v => setForm(f => ({ ...f, is_primary_registered: v }))} />
                <Label>Primary Registered Office (ROC)</Label>
              </div>

              {/* GST Section */}
              <div className="border-t pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <Switch checked={hasGst} onCheckedChange={setHasGst} />
                  <Label className="font-medium">GST Registered at this location</Label>
                </div>
                {hasGst && (
                  <div className="space-y-3 pl-2 border-l-2 border-primary/20 ml-1">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>GSTIN *</Label><Input value={form.gstin} onChange={e => setForm(f => ({ ...f, gstin: e.target.value }))} placeholder="22AAAAA0000A1Z5" /></div>
                      <div className="space-y-2">
                        <Label>Registration Type</Label>
                        <Select value={form.gst_registration_type} onValueChange={v => setForm(f => ({ ...f, gst_registration_type: v }))}>
                          <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="regular">Regular</SelectItem>
                            <SelectItem value="composition">Composition</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Registration Date</Label><Input type="date" value={form.gst_registration_date} onChange={e => setForm(f => ({ ...f, gst_registration_date: e.target.value }))} /></div>
                      <div className="space-y-2">
                        <Label>Filing Frequency</Label>
                        <Select value={form.gst_filing_frequency} onValueChange={v => setForm(f => ({ ...f, gst_filing_frequency: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="monthly">Monthly</SelectItem>
                            <SelectItem value="quarterly">Quarterly (QRMP)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Jurisdiction</Label><Input value={form.gst_jurisdiction} onChange={e => setForm(f => ({ ...f, gst_jurisdiction: e.target.value }))} placeholder="e.g. Division II, Range IV" /></div>
                      <div className="space-y-2"><Label>GST Username</Label><Input value={form.gst_username} onChange={e => setForm(f => ({ ...f, gst_username: e.target.value }))} /></div>
                    </div>
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={!form.location_name}>Add Location</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {locations.length === 0 ? (
        <EmptyState icon={MapPin} title="No business locations" description="Add your company's offices, factories, and branches." actionLabel="Add Location" onAction={() => setOpen(true)} />
      ) : (
        <div className="data-table-wrapper">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Location</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>State</TableHead>
                <TableHead>GSTIN</TableHead>
                <TableHead>Filing</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {locations.map(l => (
                <TableRow key={l.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium text-foreground">{l.location_name}</p>
                      {l.is_primary_registered && <Badge variant="outline" className="text-[10px] mt-0.5">ROC Primary</Badge>}
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="secondary" className="capitalize text-xs">{l.location_type?.replace(/_/g, " ")}</Badge></TableCell>
                  <TableCell className="text-sm">{l.state ? `${l.state} (${l.state_code})` : "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{l.gstin || "—"}</TableCell>
                  <TableCell className="text-xs capitalize">{l.gstin ? l.gst_filing_frequency : "—"}</TableCell>
                  <TableCell><Badge variant={l.is_active ? "default" : "secondary"}>{l.is_active ? "Active" : "Inactive"}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
