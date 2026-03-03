import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
import { useCompany } from "@/lib/company-context";
import PageHeader from "@/components/shared/PageHeader";
import ActionPageHint from "@/components/shared/ActionPageHint";
import RequiredFieldLabel from "@/components/shared/RequiredFieldLabel";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Package, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type AssetWithProject = Tables<"assets"> & { project?: { name: string } | null };

export default function Assets() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [assets, setAssets] = useState<AssetWithProject[]>([]);
  const [items, setItems] = useState<Tables<"items">[]>([]);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [assetOpen, setAssetOpen] = useState(false);
  const [itemOpen, setItemOpen] = useState(false);
  const [assetForm, setAssetForm] = useState({
    name: "", category: "", serial_number: "", purchase_value: "", purchase_date: "",
    location: "", custodian: "", depreciation_method: "straight_line", useful_life_years: "5",
    salvage_value: "", warranty_upto: "", project_id: "", notes: "",
  });
  const [itemForm, setItemForm] = useState({ name: "", sku: "", hsn_sac: "", uom: "pcs" });

  const fetchAll = async () => {
    if (!company) return;
    const [a, i, p] = await Promise.all([
      supabase.from("assets").select("*, project:projects(name)").eq("company_id", company.id).order("name"),
      supabase.from("items").select("*").eq("company_id", company.id).order("name"),
      supabase.from("projects").select("id, name").eq("company_id", company.id),
    ]);
    setAssets((a.data ?? []) as AssetWithProject[]);
    setItems(i.data ?? []);
    setProjects(p.data ?? []);
  };

  useEffect(() => { fetchAll(); }, [company]);

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("assets").insert({
      company_id: company.id,
      name: assetForm.name,
      category: assetForm.category || null,
      serial_number: assetForm.serial_number || null,
      purchase_value: Number(assetForm.purchase_value) || 0,
      purchase_date: assetForm.purchase_date || null,
      location: assetForm.location || null,
      custodian: assetForm.custodian || null,
      depreciation_method: assetForm.depreciation_method,
      useful_life_years: Number(assetForm.useful_life_years) || 5,
      salvage_value: Number(assetForm.salvage_value) || 0,
      warranty_upto: assetForm.warranty_upto || null,
      project_id: assetForm.project_id || null,
      notes: assetForm.notes || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Asset registered" });
    setAssetForm({ name: "", category: "", serial_number: "", purchase_value: "", purchase_date: "", location: "", custodian: "", depreciation_method: "straight_line", useful_life_years: "5", salvage_value: "", warranty_upto: "", project_id: "", notes: "" });
    setAssetOpen(false);
    fetchAll();
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("items").insert({
      company_id: company.id,
      name: itemForm.name,
      sku: itemForm.sku || null,
      hsn_sac: itemForm.hsn_sac || null,
      uom: itemForm.uom || "pcs",
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Item added" });
    setItemForm({ name: "", sku: "", hsn_sac: "", uom: "pcs" });
    setItemOpen(false);
    fetchAll();
  };

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  const calcDepreciation = (asset: AssetWithProject) => {
    if (!asset.purchase_date || !asset.purchase_value) return { current: Number(asset.purchase_value), depreciated: 0 };
    const years = (new Date().getTime() - new Date(asset.purchase_date).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    const cost = Number(asset.purchase_value);
    const salvage = Number(asset.salvage_value || 0);
    const life = Number(asset.useful_life_years || 5);
    const annualDep = (cost - salvage) / life;
    const totalDep = Math.min(annualDep * years, cost - salvage);
    return { current: Math.max(cost - totalDep, salvage), depreciated: totalDep };
  };

  const totalValue = assets.reduce((s, a) => s + Number(a.purchase_value || 0), 0);
  const totalCurrentValue = assets.reduce((s, a) => s + calcDepreciation(a).current, 0);

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Assets & Inventory"
        description={`Asset register (${assets.length}) • Total value: ${fmt(totalValue)} • Current: ${fmt(totalCurrentValue)}`}
        pageType="action"
        actions={
          <div className="flex gap-2">
            <Dialog open={itemOpen} onOpenChange={setItemOpen}>
              <DialogTrigger asChild><Button size="sm" variant="outline"><Plus className="mr-1.5 h-4 w-4" /> Add Item</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Inventory Item</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateItem} className="space-y-4 pt-2">
                  <div className="space-y-2"><Label>Name *</Label><Input value={itemForm.name} onChange={e => setItemForm(f => ({ ...f, name: e.target.value }))} required /></div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>SKU</Label><Input value={itemForm.sku} onChange={e => setItemForm(f => ({ ...f, sku: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>HSN/SAC</Label><Input value={itemForm.hsn_sac} onChange={e => setItemForm(f => ({ ...f, hsn_sac: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>UOM</Label><Input value={itemForm.uom} onChange={e => setItemForm(f => ({ ...f, uom: e.target.value }))} /></div>
                  </div>
                  <Button type="submit" className="w-full">Add Item</Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={assetOpen} onOpenChange={setAssetOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Register Asset</Button></DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Register Asset</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateAsset} className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Name *</Label><Input value={assetForm.name} onChange={e => setAssetForm(f => ({ ...f, name: e.target.value }))} required /></div>
                    <div className="space-y-2"><Label>Category</Label><Input value={assetForm.category} onChange={e => setAssetForm(f => ({ ...f, category: e.target.value }))} placeholder="Equipment / IT / Vehicle" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Serial #</Label><Input value={assetForm.serial_number} onChange={e => setAssetForm(f => ({ ...f, serial_number: e.target.value }))} /></div>
                    <div className="space-y-2">
                      <Label>Project</Label>
                      <Select value={assetForm.project_id} onValueChange={v => setAssetForm(f => ({ ...f, project_id: v }))}>
                        <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>Purchase Value (₹)</Label><Input type="number" value={assetForm.purchase_value} onChange={e => setAssetForm(f => ({ ...f, purchase_value: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Purchase Date</Label><Input type="date" value={assetForm.purchase_date} onChange={e => setAssetForm(f => ({ ...f, purchase_date: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Warranty Until</Label><Input type="date" value={assetForm.warranty_upto} onChange={e => setAssetForm(f => ({ ...f, warranty_upto: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Location</Label><Input value={assetForm.location} onChange={e => setAssetForm(f => ({ ...f, location: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Custodian</Label><Input value={assetForm.custodian} onChange={e => setAssetForm(f => ({ ...f, custodian: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2">
                      <Label>Depreciation</Label>
                      <Select value={assetForm.depreciation_method} onValueChange={v => setAssetForm(f => ({ ...f, depreciation_method: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="straight_line">Straight Line</SelectItem>
                          <SelectItem value="wdv">Written Down Value</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2"><Label>Useful Life (yrs)</Label><Input type="number" value={assetForm.useful_life_years} onChange={e => setAssetForm(f => ({ ...f, useful_life_years: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Salvage Value (₹)</Label><Input type="number" value={assetForm.salvage_value} onChange={e => setAssetForm(f => ({ ...f, salvage_value: e.target.value }))} /></div>
                  </div>
                  <Button type="submit" className="w-full">Register Asset</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      <ActionPageHint />

      <Tabs defaultValue="assets">
        <TabsList>
          <TabsTrigger value="assets">Assets ({assets.length})</TabsTrigger>
          <TabsTrigger value="inventory">Inventory ({items.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="assets" className="mt-4">
          {assets.length === 0 ? (
            <EmptyState icon={Package} title="No assets" description="Register your first asset." actionLabel="Register Asset" onAction={() => setAssetOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Category</TableHead><TableHead>Serial #</TableHead><TableHead>Location</TableHead><TableHead>Custodian</TableHead><TableHead>Project</TableHead><TableHead className="text-right">Purchase Value</TableHead><TableHead className="text-right">Current Value</TableHead></TableRow></TableHeader>
                <TableBody>
                  {assets.map(a => {
                    const dep = calcDepreciation(a);
                    return (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">{a.name}</TableCell>
                        <TableCell>{a.category || "—"}</TableCell>
                        <TableCell className="font-mono text-xs">{a.serial_number || "—"}</TableCell>
                        <TableCell className="text-sm">{a.location || "—"}</TableCell>
                        <TableCell className="text-sm">{a.custodian || "—"}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{a.project?.name || "—"}</TableCell>
                        <TableCell className="text-right font-mono">{fmt(Number(a.purchase_value))}</TableCell>
                        <TableCell className="text-right font-mono">{fmt(dep.current)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
        <TabsContent value="inventory" className="mt-4">
          {items.length === 0 ? (
            <EmptyState icon={Package} title="No inventory items" description="Add items to track." actionLabel="Add Item" onAction={() => setItemOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>SKU</TableHead><TableHead>HSN/SAC</TableHead><TableHead>UOM</TableHead></TableRow></TableHeader>
                <TableBody>
                  {items.map(i => (
                    <TableRow key={i.id}>
                      <TableCell className="font-medium">{i.name}</TableCell>
                      <TableCell className="font-mono text-xs">{i.sku || "—"}</TableCell>
                      <TableCell className="font-mono text-xs">{i.hsn_sac || "—"}</TableCell>
                      <TableCell>{i.uom || "pcs"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
