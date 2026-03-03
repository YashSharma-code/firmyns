import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import PageHeader from "@/components/shared/PageHeader";
import ActionPageHint from "@/components/shared/ActionPageHint";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Building2, Landmark, Users, MapPin, Palette, ShieldCheck, Upload } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import TeamAccessTab from "@/components/settings/TeamAccessTab";
import BusinessLocationsTab from "@/components/settings/BusinessLocationsTab";
import BulkImportDialog from "@/components/shared/BulkImportDialog";

const INDIAN_STATES = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat",
  "Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh",
  "Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab",
  "Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh",
  "Uttarakhand","West Bengal","Delhi","Jammu & Kashmir","Ladakh","Puducherry",
];

function TeamFromPayrollSection({ companyId }: { companyId?: string }) {
  interface EmployeeSummary { id: string; name: string; designation: string | null; department: string | null; email: string | null; phone: string | null; status: string; employment_type: string | null; join_date: string | null; }
  const [employees, setEmployees] = useState<EmployeeSummary[]>([]);
  useEffect(() => {
    if (!companyId) return;
    supabase.from("employees").select("id, name, designation, department, email, phone, status, employment_type, join_date")
      .eq("company_id", companyId).order("name").then(({ data }) => setEmployees(data ?? []));
  }, [companyId]);

  return (
    <div className="data-table-wrapper max-w-4xl">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Designation</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {employees.map(e => (
            <TableRow key={e.id}>
              <TableCell className="font-medium text-foreground">{e.name}</TableCell>
              <TableCell className="text-sm">{e.designation || "—"}</TableCell>
              <TableCell className="text-sm">{e.department || "—"}</TableCell>
              <TableCell className="text-sm">{e.email || "—"}</TableCell>
              <TableCell><Badge variant="outline" className="capitalize text-xs">{(e.employment_type || "full_time").replace("_", " ")}</Badge></TableCell>
              <TableCell><Badge variant={e.status === "active" ? "default" : "secondary"} className="capitalize">{e.status}</Badge></TableCell>
            </TableRow>
          ))}
          {employees.length === 0 && (
            <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-6">No employees added in Payroll yet. Go to People & Payroll to add team members.</TableCell></TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export default function SettingsPage() {
  const { company, refetch } = useCompany();
  const { toast } = useToast();

  // Company fields
  const [name, setName] = useState("");
  const [tradeName, setTradeName] = useState("");
  const [cin, setCin] = useState("");
  const [pan, setPan] = useState("");
  const [gstin, setGstin] = useState("");
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [registeredAddress, setRegisteredAddress] = useState("");
  const [corporateAddress, setCorporateAddress] = useState("");
  const [gstState, setGstState] = useState("");
  const [fyMonth, setFyMonth] = useState(4);
  const [logoUrl, setLogoUrl] = useState("");
  const [logoUploading, setLogoUploading] = useState(false);
  const [signatureBlock, setSignatureBlock] = useState("");

  // Team
  const [members, setMembers] = useState<Tables<"company_users">[]>([]);

  // Branches
  const [branches, setBranches] = useState<Tables<"company_branches">[]>([]);
  const [branchOpen, setBranchOpen] = useState(false);
  const [branchForm, setBranchForm] = useState({ branch_name: "", address: "", city: "", state: "", pincode: "" });

  // Bank accounts
  const [bankAccounts, setBankAccounts] = useState<Tables<"bank_accounts">[]>([]);
  const [bankOpen, setBankOpen] = useState(false);
  const [bankForm, setBankForm] = useState({ account_name: "", account_number: "", bank_name: "", ifsc: "", opening_balance: "" });

  useEffect(() => {
    if (!company) return;
    const c = company;
    setName(c.name || "");
    setTradeName(c.trade_name || "");
    setCin(c.cin || "");
    setPan(c.pan || "");
    setGstin(c.gstin || "");
    setWebsite(c.website || "");
    setEmail(c.email || "");
    setPhone(c.phone || "");
    setRegisteredAddress(c.registered_address || c.address || "");
    setCorporateAddress(c.corporate_office_address || "");
    setGstState(c.gst_state || "");
    setFyMonth(c.financial_year_start_month || 4);
    setLogoUrl(c.logo_url || "");
    setSignatureBlock(c.signature_block || "");

    // Load related data
    Promise.all([
      supabase.from("company_users").select("*").eq("company_id", company.id),
      supabase.from("company_branches").select("*").eq("company_id", company.id).order("created_at"),
      supabase.from("bank_accounts").select("*").eq("company_id", company.id).order("created_at"),
    ]).then(([cu, br, ba]) => {
      setMembers(cu.data ?? []);
      setBranches(br.data ?? []);
      setBankAccounts(ba.data ?? []);
    });
  }, [company]);

  const handleSave = async () => {
    if (!company) return;
    const { error } = await supabase.from("companies").update({
      name,
      gstin: gstin || null,
      address: registeredAddress || null,
      financial_year_start_month: fyMonth,
      // New fields via any cast
      trade_name: tradeName || null,
      cin: cin || null,
      pan: pan || null,
      website: website || null,
      email: email || null,
      phone: phone || null,
      registered_address: registeredAddress || null,
      corporate_office_address: corporateAddress || null,
      gst_state: gstState || null,
      logo_url: logoUrl || null,
      signature_block: signatureBlock || null,
    }).eq("id", company.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Settings saved" });
    refetch();
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !company) return;
    setLogoUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `${company.id}/logo-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from("logos").upload(path, file, { upsert: true });
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabase.storage.from("logos").getPublicUrl(path);
      setLogoUrl(urlData.publicUrl);
      toast({ title: "Logo uploaded" });
    } catch (err: unknown) {
      toast({ title: "Upload failed", description: err instanceof Error ? err.message : "Unknown error", variant: "destructive" });
    } finally {
      setLogoUploading(false);
      e.target.value = "";
    }
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("company_branches").insert({
      company_id: company.id,
      branch_name: branchForm.branch_name,
      address: branchForm.address || null,
      city: branchForm.city || null,
      state: branchForm.state || null,
      pincode: branchForm.pincode || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Branch added" });
    setBranchForm({ branch_name: "", address: "", city: "", state: "", pincode: "" });
    setBranchOpen(false);
    const { data } = await supabase.from("company_branches").select("*").eq("company_id", company.id).order("created_at");
    setBranches(data ?? []);
  };

  const handleAddBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("bank_accounts").insert({
      company_id: company.id,
      account_name: bankForm.account_name,
      account_number: bankForm.account_number || null,
      bank_name: bankForm.bank_name || null,
      ifsc: bankForm.ifsc || null,
      opening_balance: Number(bankForm.opening_balance) || 0,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Bank account added" });
    setBankForm({ account_name: "", account_number: "", bank_name: "", ifsc: "", opening_balance: "" });
    setBankOpen(false);
    const { data } = await supabase.from("bank_accounts").select("*").eq("company_id", company.id).order("created_at");
    setBankAccounts(data ?? []);
  };

  const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

  return (
    <div>
      <Tabs defaultValue="company">
        <TabsList className="flex flex-wrap h-auto gap-1 mb-4">
          <TabsTrigger value="company"><Building2 className="h-3.5 w-3.5 mr-1" />Company</TabsTrigger>
          <TabsTrigger value="locations"><MapPin className="h-3.5 w-3.5 mr-1" />Locations</TabsTrigger>
          <TabsTrigger value="addresses"><MapPin className="h-3.5 w-3.5 mr-1" />Addresses</TabsTrigger>
          <TabsTrigger value="banks"><Landmark className="h-3.5 w-3.5 mr-1" />Banks ({bankAccounts.length})</TabsTrigger>
          <TabsTrigger value="branding"><Palette className="h-3.5 w-3.5 mr-1" />Branding</TabsTrigger>
          <TabsTrigger value="team"><Users className="h-3.5 w-3.5 mr-1" />Team ({members.length})</TabsTrigger>
          <TabsTrigger value="access"><ShieldCheck className="h-3.5 w-3.5 mr-1" />Team & Access</TabsTrigger>
        </TabsList>

        {/* COMPANY TAB */}
        <TabsContent value="company" className="mt-4">
          <Card className="max-w-2xl">
            <CardHeader><CardTitle className="text-base">Company Details</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Legal Name *</Label><Input value={name} onChange={e => setName(e.target.value)} /></div>
                <div className="space-y-2"><Label>Trade Name</Label><Input value={tradeName} onChange={e => setTradeName(e.target.value)} /></div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2"><Label>CIN</Label><Input value={cin} onChange={e => setCin(e.target.value)} placeholder="U72200MH2020PTC123456" /></div>
                <div className="space-y-2"><Label>PAN</Label><Input value={pan} onChange={e => setPan(e.target.value)} placeholder="ABCDE1234F" /></div>
                <div className="space-y-2"><Label>GSTIN</Label><Input value={gstin} onChange={e => setGstin(e.target.value)} placeholder="22AAAAA0000A1Z5" /></div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2"><Label>Website</Label><Input value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://" /></div>
                <div className="space-y-2"><Label>Email</Label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
                <div className="space-y-2"><Label>Phone</Label><Input value={phone} onChange={e => setPhone(e.target.value)} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>GST State</Label>
                  <Select value={gstState} onValueChange={setGstState}>
                    <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                    <SelectContent>{INDIAN_STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Financial Year Start</Label>
                  <Select value={String(fyMonth)} onValueChange={v => setFyMonth(Number(v))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{MONTHS.map((m, i) => <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={handleSave} size="sm">Save Changes</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* LOCATIONS TAB */}
        <TabsContent value="locations" className="mt-4">
          <BusinessLocationsTab />
        </TabsContent>

        {/* ADDRESSES TAB */}
        <TabsContent value="addresses" className="mt-4">
          <div className="space-y-4 max-w-2xl">
            <Card>
              <CardHeader><CardTitle className="text-base">Registered Address</CardTitle></CardHeader>
              <CardContent><Textarea value={registeredAddress} onChange={e => setRegisteredAddress(e.target.value)} rows={2} /><Button onClick={handleSave} size="sm" className="mt-2">Save</Button></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Corporate Office</CardTitle></CardHeader>
              <CardContent><Textarea value={corporateAddress} onChange={e => setCorporateAddress(e.target.value)} rows={2} /><Button onClick={handleSave} size="sm" className="mt-2">Save</Button></CardContent>
            </Card>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Branches ({branches.length})</CardTitle>
                  <Dialog open={branchOpen} onOpenChange={setBranchOpen}>
                    <DialogTrigger asChild><Button size="sm" variant="outline"><Plus className="h-4 w-4 mr-1" /> Add Branch</Button></DialogTrigger>
                    <DialogContent>
                      <DialogHeader><DialogTitle>Add Branch</DialogTitle></DialogHeader>
                      <form onSubmit={handleAddBranch} className="space-y-4 pt-2">
                        <div className="space-y-2"><Label>Branch Name *</Label><Input value={branchForm.branch_name} onChange={e => setBranchForm(f => ({ ...f, branch_name: e.target.value }))} required /></div>
                        <div className="space-y-2"><Label>Address</Label><Input value={branchForm.address} onChange={e => setBranchForm(f => ({ ...f, address: e.target.value }))} /></div>
                        <div className="grid grid-cols-3 gap-3">
                          <div className="space-y-2"><Label>City</Label><Input value={branchForm.city} onChange={e => setBranchForm(f => ({ ...f, city: e.target.value }))} /></div>
                          <div className="space-y-2"><Label>State</Label><Input value={branchForm.state} onChange={e => setBranchForm(f => ({ ...f, state: e.target.value }))} /></div>
                          <div className="space-y-2"><Label>Pincode</Label><Input value={branchForm.pincode} onChange={e => setBranchForm(f => ({ ...f, pincode: e.target.value }))} /></div>
                        </div>
                        <Button type="submit" className="w-full" disabled={!branchForm.branch_name}>Add Branch</Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                {branches.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No branches added yet.</p>
                ) : (
                  <div className="space-y-2">
                    {branches.map(b => (
                      <div key={b.id} className="flex items-center justify-between rounded-md bg-muted px-3 py-2">
                        <div>
                          <p className="text-sm font-medium text-foreground">{b.branch_name}</p>
                          <p className="text-xs text-muted-foreground">{[b.address, b.city, b.state, b.pincode].filter(Boolean).join(", ")}</p>
                        </div>
                        <Badge variant={b.is_active ? "default" : "secondary"}>{b.is_active ? "Active" : "Inactive"}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* BANKS TAB */}
        <TabsContent value="banks" className="mt-4">
          <div className="max-w-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-muted-foreground">Bank Accounts</h3>
              <Dialog open={bankOpen} onOpenChange={setBankOpen}>
                <DialogTrigger asChild><Button size="sm" variant="outline"><Plus className="h-4 w-4 mr-1" /> Add Account</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Add Bank Account</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddBank} className="space-y-4 pt-2">
                    <div className="space-y-2"><Label>Account Name *</Label><Input value={bankForm.account_name} onChange={e => setBankForm(f => ({ ...f, account_name: e.target.value }))} required /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Account Number</Label><Input value={bankForm.account_number} onChange={e => setBankForm(f => ({ ...f, account_number: e.target.value }))} /></div>
                      <div className="space-y-2"><Label>IFSC</Label><Input value={bankForm.ifsc} onChange={e => setBankForm(f => ({ ...f, ifsc: e.target.value }))} /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Bank Name</Label><Input value={bankForm.bank_name} onChange={e => setBankForm(f => ({ ...f, bank_name: e.target.value }))} /></div>
                      <div className="space-y-2"><Label>Opening Balance (₹)</Label><Input type="number" value={bankForm.opening_balance} onChange={e => setBankForm(f => ({ ...f, opening_balance: e.target.value }))} /></div>
                    </div>
                    <Button type="submit" className="w-full" disabled={!bankForm.account_name}>Add Account</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Account Name</TableHead><TableHead>Bank</TableHead><TableHead>Account No.</TableHead><TableHead>IFSC</TableHead><TableHead>Primary</TableHead></TableRow></TableHeader>
                <TableBody>
                  {bankAccounts.map(ba => (
                    <TableRow key={ba.id}>
                      <TableCell className="font-medium text-foreground">{ba.account_name}</TableCell>
                      <TableCell>{ba.bank_name || "—"}</TableCell>
                      <TableCell className="font-mono text-xs">{ba.account_number || "—"}</TableCell>
                      <TableCell className="font-mono text-xs">{ba.ifsc || "—"}</TableCell>
                      <TableCell>{ba.is_primary ? <Badge>Primary</Badge> : <Badge variant="outline">Secondary</Badge>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        {/* BRANDING TAB */}
        <TabsContent value="branding" className="mt-4">
          <Card className="max-w-lg">
            <CardHeader><CardTitle className="text-base">Branding & Templates</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Company Logo</Label>
                {logoUrl && <img src={logoUrl} alt="Logo preview" className="h-16 rounded border object-contain bg-background p-1" />}
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="relative"
                    disabled={logoUploading}
                    onClick={() => document.getElementById("logo-upload")?.click()}
                  >
                    <Upload className="h-4 w-4 mr-1" />
                    {logoUploading ? "Uploading…" : "Upload Logo"}
                  </Button>
                  <input
                    id="logo-upload"
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml,image/webp"
                    className="hidden"
                    onChange={handleLogoUpload}
                  />
                  <span className="text-xs text-muted-foreground">or</span>
                  <Input
                    value={logoUrl}
                    onChange={e => setLogoUrl(e.target.value)}
                    placeholder="Paste image URL"
                    className="flex-1"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Signature Block</Label>
                <Textarea value={signatureBlock} onChange={e => setSignatureBlock(e.target.value)} rows={3} placeholder="Authorized Signatory&#10;Name, Designation" />
              </div>
              <Button onClick={handleSave} size="sm">Save Branding</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TEAM TAB — fetches from employees (payroll) */}
        <TabsContent value="team" className="mt-4">
          <div className="flex items-center justify-between mb-4 max-w-4xl">
            <h3 className="text-sm font-medium text-muted-foreground">Team Members</h3>
            <BulkImportDialog type="employees" />
          </div>
          <TeamFromPayrollSection companyId={company?.id} />
        </TabsContent>
        {/* TEAM & ACCESS TAB */}
        <TabsContent value="access" className="mt-4">
          <TeamAccessTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
