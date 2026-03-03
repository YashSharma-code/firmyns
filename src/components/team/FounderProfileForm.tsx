import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Pencil, Trash2, UserPlus, X } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";

interface FounderProfile {
  id: string;
  full_name: string;
  title: string | null;
  role_category: string;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  domain_expertise: string[] | null;
  skill_tags: string[] | null;
  education: string | null;
  prior_experience: string | null;
  prior_exits: string | null;
  equity_percentage: number | null;
  vesting_status: string;
  bio: string | null;
  responsibilities: string | null;
  joined_date: string | null;
  display_order: number;
  is_active: boolean;
}

const EMPTY_FORM = {
  full_name: "",
  title: "",
  role_category: "founder",
  email: "",
  phone: "",
  linkedin_url: "",
  domain_expertise: [] as string[],
  skill_tags: [] as string[],
  education: "",
  prior_experience: "",
  prior_exits: "",
  equity_percentage: "",
  vesting_status: "not_applicable",
  bio: "",
  responsibilities: "",
  joined_date: "",
  display_order: "0",
};

const SKILL_OPTIONS = ["Tech", "Ops", "Sales", "Marketing", "Finance", "Domain", "Product", "Design", "Legal", "HR"];
const ROLE_CATEGORIES = [
  { value: "founder", label: "Founder" },
  { value: "co_founder", label: "Co-Founder" },
  { value: "key_hire", label: "Key Hire" },
  { value: "advisor", label: "Advisor" },
];

export default function FounderProfileForm() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<FounderProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [domainInput, setDomainInput] = useState("");

  const load = async () => {
    if (!company?.id) return;
    const { data } = await supabase
      .from("founder_profiles")
      .select("*")
      .eq("company_id", company.id)
      .order("display_order", { ascending: true });
    setProfiles((data ?? []) as FounderProfile[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, [company?.id]);

  const openEdit = (p: FounderProfile) => {
    setEditId(p.id);
    setForm({
      full_name: p.full_name,
      title: p.title || "",
      role_category: p.role_category,
      email: p.email || "",
      phone: p.phone || "",
      linkedin_url: p.linkedin_url || "",
      domain_expertise: p.domain_expertise || [],
      skill_tags: p.skill_tags || [],
      education: p.education || "",
      prior_experience: p.prior_experience || "",
      prior_exits: p.prior_exits || "",
      equity_percentage: p.equity_percentage != null ? String(p.equity_percentage) : "",
      vesting_status: p.vesting_status,
      bio: p.bio || "",
      responsibilities: p.responsibilities || "",
      joined_date: p.joined_date || "",
      display_order: String(p.display_order),
    });
    setOpen(true);
  };

  const openNew = () => {
    setEditId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const handleSave = async () => {
    if (!company?.id || !form.full_name) return;
    const payload = {
      company_id: company.id,
      full_name: form.full_name,
      title: form.title || null,
      role_category: form.role_category,
      email: form.email || null,
      phone: form.phone || null,
      linkedin_url: form.linkedin_url || null,
      domain_expertise: form.domain_expertise.length ? form.domain_expertise : null,
      skill_tags: form.skill_tags.length ? form.skill_tags : null,
      education: form.education || null,
      prior_experience: form.prior_experience || null,
      prior_exits: form.prior_exits || null,
      equity_percentage: form.equity_percentage ? Number(form.equity_percentage) : null,
      vesting_status: form.vesting_status,
      bio: form.bio || null,
      responsibilities: form.responsibilities || null,
      joined_date: form.joined_date || null,
      display_order: Number(form.display_order) || 0,
    };

    if (editId) {
      const { error } = await supabase.from("founder_profiles").update(payload).eq("id", editId);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Profile updated" });
    } else {
      const { error } = await supabase.from("founder_profiles").insert(payload);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Profile added" });
    }
    setOpen(false);
    load();
  };

  const handleDelete = async (id: string) => {
    await supabase.from("founder_profiles").update({ is_active: false }).eq("id", id);
    toast({ title: "Profile removed" });
    load();
  };

  const toggleSkill = (skill: string) => {
    setForm(f => ({
      ...f,
      skill_tags: f.skill_tags.includes(skill)
        ? f.skill_tags.filter(s => s !== skill)
        : [...f.skill_tags, skill],
    }));
  };

  const addDomain = () => {
    const trimmed = domainInput.trim();
    if (trimmed && !form.domain_expertise.includes(trimmed)) {
      setForm(f => ({ ...f, domain_expertise: [...f.domain_expertise, trimmed] }));
      setDomainInput("");
    }
  };

  if (loading) return <div className="py-8 text-center text-muted-foreground">Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{profiles.filter(p => p.is_active).length} team member(s)</p>
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1" /> Add Profile</Button>
      </div>

      {profiles.filter(p => p.is_active).length === 0 ? (
        <EmptyState icon={UserPlus} title="No profiles yet" description="Add founder and key team member profiles." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Skills</TableHead>
              <TableHead>Equity</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {profiles.filter(p => p.is_active).map(p => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.full_name}</TableCell>
                <TableCell className="text-sm">{p.title || "—"}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="capitalize text-xs">
                    {p.role_category.replace("_", " ")}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {p.skill_tags?.slice(0, 3).map(t => (
                      <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
                    ))}
                    {(p.skill_tags?.length ?? 0) > 3 && <span className="text-xs text-muted-foreground">+{(p.skill_tags?.length ?? 0) - 3}</span>}
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm">{p.equity_percentage != null ? `${p.equity_percentage}%` : "—"}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(p)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(p.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Edit" : "Add"} Team Profile</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-2">
              <Label>Full Name *</Label>
              <Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Title / Designation</Label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Co-Founder & CTO" />
            </div>
            <div className="space-y-2">
              <Label>Role Category</Label>
              <Select value={form.role_category} onValueChange={v => setForm(f => ({ ...f, role_category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROLE_CATEGORIES.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>LinkedIn URL</Label>
              <Input value={form.linkedin_url} onChange={e => setForm(f => ({ ...f, linkedin_url: e.target.value }))} placeholder="https://linkedin.com/in/..." />
            </div>
            <div className="space-y-2">
              <Label>Equity %</Label>
              <Input type="number" step="0.001" min="0" max="100" value={form.equity_percentage} onChange={e => setForm(f => ({ ...f, equity_percentage: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Vesting Status</Label>
              <Select value={form.vesting_status} onValueChange={v => setForm(f => ({ ...f, vesting_status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="not_applicable">Not Applicable</SelectItem>
                  <SelectItem value="vesting">Vesting</SelectItem>
                  <SelectItem value="fully_vested">Fully Vested</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Joined Date</Label>
              <Input type="date" value={form.joined_date} onChange={e => setForm(f => ({ ...f, joined_date: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Display Order</Label>
              <Input type="number" value={form.display_order} onChange={e => setForm(f => ({ ...f, display_order: e.target.value }))} />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <Label>Skill Tags</Label>
              <div className="flex flex-wrap gap-2">
                {SKILL_OPTIONS.map(s => (
                  <Badge
                    key={s}
                    variant={form.skill_tags.includes(s) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => toggleSkill(s)}
                  >
                    {s}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2 space-y-2">
              <Label>Domain Expertise</Label>
              <div className="flex gap-2">
                <Input value={domainInput} onChange={e => setDomainInput(e.target.value)} placeholder="e.g. AI/ML, Supply Chain" onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addDomain())} />
                <Button type="button" size="sm" onClick={addDomain}>Add</Button>
              </div>
              {form.domain_expertise.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {form.domain_expertise.map(d => (
                    <Badge key={d} variant="secondary" className="gap-1">
                      {d}
                      <button onClick={() => setForm(f => ({ ...f, domain_expertise: f.domain_expertise.filter(x => x !== d) }))}>
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="sm:col-span-2 space-y-2">
              <Label>Education</Label>
              <Input value={form.education} onChange={e => setForm(f => ({ ...f, education: e.target.value }))} placeholder="e.g. IIT Delhi, B.Tech Computer Science" />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>Prior Experience</Label>
              <Textarea value={form.prior_experience} onChange={e => setForm(f => ({ ...f, prior_experience: e.target.value }))} rows={2} placeholder="Key prior roles and companies..." />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>Prior Exits</Label>
              <Input value={form.prior_exits} onChange={e => setForm(f => ({ ...f, prior_exits: e.target.value }))} placeholder="Previous startup exits, if any" />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>Responsibilities (what they own)</Label>
              <Textarea value={form.responsibilities} onChange={e => setForm(f => ({ ...f, responsibilities: e.target.value }))} rows={2} placeholder="e.g. Product development, engineering team, tech strategy..." />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>Short Bio</Label>
              <Textarea value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} rows={3} placeholder="Professional bio for investor pitch..." />
            </div>

            <div className="sm:col-span-2">
              <Button className="w-full" onClick={handleSave} disabled={!form.full_name}>
                {editId ? "Update Profile" : "Add Profile"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
