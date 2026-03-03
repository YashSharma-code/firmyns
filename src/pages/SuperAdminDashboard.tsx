import { useState, useEffect, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { seedChartOfAccounts } from "@/lib/seed-coa";
import PageHeader from "@/components/shared/PageHeader";
const StakeholderRegistrations = lazy(() => import("@/components/admin/StakeholderRegistrations"));
const SubscriptionManager = lazy(() => import("@/components/admin/SubscriptionManager"));
const InviteStakeholderDialog = lazy(() => import("@/components/admin/InviteStakeholderDialog"));
import StatCard from "@/components/shared/StatCard";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import InviteUsersDialog from "@/components/settings/InviteUsersDialog";
import {
  Users, Building2, GraduationCap, ScrollText, Settings,
  Plus, FileText, Shield, CheckCircle, XCircle, Loader2, UserPlus, BarChart3, Activity,
  CreditCard, UserCheck,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import type { IncubationProgram, PolicyVersion, PlatformSetting, AuditLogEntry } from "@/types/domain";

interface CompanyRow {
  id: string;
  name: string;
  onboarding_status: string;
  max_users: number;
  created_at: string;
  email: string | null;
  entity_type: string | null;
  _user_count?: number;
}

export default function SuperAdminDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState("startups");
  const PLATFORM_COMPANY_ID = "00000000-0000-0000-0000-000000000001";

  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [companyCount, setCompanyCount] = useState(0);
  const [userCount, setUserCount] = useState(0);
  const [programCount, setProgramCount] = useState(0);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [settings, setSettings] = useState<PlatformSetting[]>([]);
  const [policies, setPolicies] = useState<PolicyVersion[]>([]);
  const [programs, setPrograms] = useState<IncubationProgram[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [usageSummary, setUsageSummary] = useState<any[]>([]);
  const [docCount, setDocCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Create startup form
  const [createOpen, setCreateOpen] = useState(false);
  const [newStartup, setNewStartup] = useState({ name: "", founder_email: "", max_users: "5" });
  const [creating, setCreating] = useState(false);

  const [programOpen, setProgramOpen] = useState(false);
  const [newProgram, setNewProgram] = useState({ name: "", organization_name: "", program_type: "incubation", description: "" });

  const [policyOpen, setPolicyOpen] = useState(false);
  const [newPolicy, setNewPolicy] = useState({ policy_type: "terms_of_use", version: "", title: "", content: "" });

  const loadData = async () => {
    const [companiesRes, usersRes, progs, logs, sets, pols, cuRes, activityRes, docsCount] = await Promise.all([
      supabase.from("companies").select("id, name, onboarding_status, max_users, created_at, email, entity_type").neq("id", PLATFORM_COMPANY_ID).order("created_at", { ascending: false }),
      supabase.from("company_users").select("id", { count: "exact", head: true }),
      supabase.from("incubation_programs").select("*").order("created_at", { ascending: false }),
      supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("platform_settings").select("*"),
      supabase.from("policy_versions").select("*").order("created_at", { ascending: false }),
      supabase.from("company_users").select("id, user_id, company_id, role, is_active, approval_status, created_at, onboarding_completed"),
      supabase.from("activity_log").select("company_id, created_at").gte("created_at", new Date(Date.now() - 30 * 86400000).toISOString()),
      supabase.from("documents").select("id", { count: "exact", head: true }),
    ]);

    const companyList = (companiesRes.data ?? []) as CompanyRow[];

    // Get user counts per company
    const cuData = cuRes.data ?? [];
    const countMap: Record<string, number> = {};
    cuData.forEach((cu: any) => { countMap[cu.company_id] = (countMap[cu.company_id] || 0) + 1; });
    companyList.forEach(c => { c._user_count = countMap[c.id] || 0; });

    // Build users list with company info
    const companyMap: Record<string, string> = {};
    companyList.forEach(c => { companyMap[c.id] = c.name; });
    const usersList = cuData
      .filter((cu: any) => cu.company_id !== PLATFORM_COMPANY_ID)
      .map((cu: any) => ({
        ...cu,
        company_name: companyMap[cu.company_id] || "Unknown",
      }));

    // Build usage summary per company
    const activityData = activityRes.data ?? [];
    const activityCountMap: Record<string, number> = {};
    activityData.forEach((a: any) => { activityCountMap[a.company_id] = (activityCountMap[a.company_id] || 0) + 1; });
    const usageSummaryData = companyList.map(c => ({
      company_id: c.id,
      company_name: c.name,
      onboarding_status: c.onboarding_status,
      active_users: cuData.filter((cu: any) => cu.company_id === c.id && cu.is_active).length,
      max_users: c.max_users,
      actions_30d: activityCountMap[c.id] || 0,
      last_activity: activityData.filter((a: any) => a.company_id === c.id).sort((a: any, b: any) => b.created_at.localeCompare(a.created_at))[0]?.created_at || null,
    }));

    setUsageSummary(usageSummaryData);
    setDocCount(docsCount.count ?? 0);
    setCompanies(companyList);
    setCompanyCount(companyList.length);
    setUserCount(usersRes.count ?? 0);
    setProgramCount(progs.data?.length ?? 0);
    setAuditLogs((logs.data ?? []) as AuditLogEntry[]);
    setSettings((sets.data ?? []) as unknown as PlatformSetting[]);
    setPolicies((pols.data ?? []) as unknown as PolicyVersion[]);
    setPrograms((progs.data ?? []) as unknown as IncubationProgram[]);
    setAllUsers(usersList);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const handleCreateStartup = async () => {
    if (!user || !newStartup.name) return;
    setCreating(true);
    try {
      // 1. Create company
      const { data: co, error: coErr } = await supabase
        .from("companies")
        .insert({
          name: newStartup.name,
          onboarding_status: "approved",
          max_users: Number(newStartup.max_users) || 5,
          approved_by: user.id,
          approved_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      if (coErr) throw coErr;

      // 2. Seed chart of accounts
      await seedChartOfAccounts(supabase, co.id);

      // 3. If founder email provided, send invite
      if (newStartup.founder_email.trim()) {
        const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
        const { data: { session } } = await supabase.auth.getSession();
        await fetch(`https://${projectId}.supabase.co/functions/v1/invite-users`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            emails: [newStartup.founder_email.trim()],
            company_id: co.id,
            role: "founder",
          }),
        });
      }

      toast({ title: "Startup created", description: `${newStartup.name} has been onboarded.` });
      setCreateOpen(false);
      setNewStartup({ name: "", founder_email: "", max_users: "5" });
      loadData();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (companyId: string, status: string) => {
    const updates: any = { onboarding_status: status };
    if (status === "approved") {
      updates.approved_by = user?.id;
      updates.approved_at = new Date().toISOString();
    }
    const { error } = await supabase.from("companies").update(updates).eq("id", companyId);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    
    // When approving, also approve all pending company_users for this company
    if (status === "approved" || status === "active") {
      await supabase.from("company_users")
        .update({ approval_status: "approved" } as any)
        .eq("company_id", companyId)
        .eq("approval_status", "pending");
    }
    
    toast({ title: `Status updated to ${status}` });
    loadData();
  };

  const handleMaxUsersChange = async (companyId: string, maxUsers: number) => {
    const { error } = await supabase.from("companies").update({ max_users: maxUsers }).eq("id", companyId);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "User limit updated" });
    loadData();
  };

  const createProgram = async () => {
    if (!user) return;
    const { error } = await supabase.from("incubation_programs").insert({
      ...newProgram,
      managed_by_user_id: user.id,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Program created" });
    setProgramOpen(false);
    setNewProgram({ name: "", organization_name: "", program_type: "incubation", description: "" });
    loadData();
  };

  const createPolicy = async () => {
    await supabase.from("policy_versions").update({ is_current: false }).eq("policy_type", newPolicy.policy_type).eq("is_current", true);
    const { error } = await supabase.from("policy_versions").insert({ ...newPolicy, is_current: true });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Policy version created" });
    setPolicyOpen(false);
    setNewPolicy({ policy_type: "terms_of_use", version: "", title: "", content: "" });
    loadData();
  };

  const updateSetting = async (key: string, value: string) => {
    if (!user) return;
    const { error } = await supabase.from("platform_settings")
      .update({ value, updated_by: user.id, updated_at: new Date().toISOString() })
      .eq("key", key);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Setting updated" });
    setSettings(prev => prev.map(s => s.key === key ? { ...s, value } : s));
  };

  const statusBadge = (status: string) => {
    const map: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      active: "default", approved: "default", pending: "outline", suspended: "destructive", rejected: "destructive",
    };
    return <Badge variant={map[status] || "secondary"} className="capitalize">{status}</Badge>;
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <PageHeader title="Platform Admin" description="Manage startups, programs, policies, and platform settings" />
        <InviteUsersDialog />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <StatCard title="Startups" value={String(companyCount)} icon={Building2} />
        <StatCard title="Users" value={String(userCount)} icon={Users} />
        <StatCard title="Documents" value={String(docCount)} icon={FileText} />
        <StatCard title="Programs" value={String(programCount)} icon={GraduationCap} />
        <StatCard title="Active (30d)" value={String(usageSummary.filter(u => u.actions_30d > 0).length)} icon={Activity} />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex flex-wrap h-auto gap-1 mb-4">
          <TabsTrigger value="startups"><Building2 className="h-3.5 w-3.5 mr-1" />Startups</TabsTrigger>
          <TabsTrigger value="users"><Users className="h-3.5 w-3.5 mr-1" />Users</TabsTrigger>
          <TabsTrigger value="stakeholders"><UserCheck className="h-3.5 w-3.5 mr-1" />Stakeholders</TabsTrigger>
          <TabsTrigger value="subscriptions"><CreditCard className="h-3.5 w-3.5 mr-1" />Subscriptions</TabsTrigger>
          <TabsTrigger value="usage"><BarChart3 className="h-3.5 w-3.5 mr-1" />Usage & Analytics</TabsTrigger>
          <TabsTrigger value="programs"><GraduationCap className="h-3.5 w-3.5 mr-1" />Programs</TabsTrigger>
          <TabsTrigger value="policies"><FileText className="h-3.5 w-3.5 mr-1" />Policies</TabsTrigger>
          <TabsTrigger value="audit"><ScrollText className="h-3.5 w-3.5 mr-1" />Audit Logs</TabsTrigger>
          <TabsTrigger value="settings"><Settings className="h-3.5 w-3.5 mr-1" />Settings</TabsTrigger>
        </TabsList>

        {/* STARTUPS TAB */}
        <TabsContent value="startups">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">{companies.length} startup(s) on platform</p>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Onboard Startup</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Onboard New Startup</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label>Company Name *</Label>
                    <Input value={newStartup.name} onChange={e => setNewStartup(s => ({ ...s, name: e.target.value }))} placeholder="e.g. Wattcycle" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Founder Email (sends invite)</Label>
                    <Input type="email" value={newStartup.founder_email} onChange={e => setNewStartup(s => ({ ...s, founder_email: e.target.value }))} placeholder="founder@startup.com" />
                  </div>
                  <div className="space-y-2">
                    <Label>Max Users</Label>
                    <Input type="number" min={1} max={100} value={newStartup.max_users} onChange={e => setNewStartup(s => ({ ...s, max_users: e.target.value }))} />
                  </div>
                  <Button className="w-full" onClick={handleCreateStartup} disabled={!newStartup.name || creating}>
                    {creating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <UserPlus className="h-4 w-4 mr-2" />}
                    {creating ? "Creating..." : "Create & Invite Founder"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Startup</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Users</TableHead>
                    <TableHead>Max Users</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {companies.map(c => (
                    <TableRow key={c.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{c.name}</p>
                          {c.email && <p className="text-xs text-muted-foreground">{c.email}</p>}
                        </div>
                      </TableCell>
                      <TableCell>{statusBadge(c.onboarding_status)}</TableCell>
                      <TableCell className="font-mono text-sm">{c._user_count ?? 0}</TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={1}
                          max={100}
                          className="w-20 h-8"
                          defaultValue={c.max_users}
                          onBlur={e => {
                            const val = Number(e.target.value);
                            if (val && val !== c.max_users) handleMaxUsersChange(c.id, val);
                          }}
                        />
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(c.created_at), "dd MMM yyyy")}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {c.onboarding_status === "pending" && (
                            <>
                              <Button size="sm" variant="ghost" className="text-primary" onClick={() => handleStatusChange(c.id, "approved")}>
                                <CheckCircle className="h-4 w-4 mr-1" /> Approve
                              </Button>
                              <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleStatusChange(c.id, "rejected")}>
                                <XCircle className="h-4 w-4 mr-1" /> Reject
                              </Button>
                            </>
                          )}
                          {c.onboarding_status === "approved" && (
                            <Button size="sm" variant="ghost" onClick={() => handleStatusChange(c.id, "active")}>
                              Activate
                            </Button>
                          )}
                          {c.onboarding_status === "active" && (
                            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleStatusChange(c.id, "suspended")}>
                              Suspend
                            </Button>
                          )}
                          {c.onboarding_status === "suspended" && (
                            <Button size="sm" variant="ghost" onClick={() => handleStatusChange(c.id, "active")}>
                              Reactivate
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {companies.length === 0 && (
                    <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No startups yet. Click "Onboard Startup" to begin.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* USERS TAB */}
        <TabsContent value="users">
          <p className="text-sm text-muted-foreground mb-4">{allUsers.length} user(s) across all companies</p>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User ID</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead>Onboarded</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allUsers.map((u: any) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-mono text-xs">{u.user_id?.slice(0, 12)}…</TableCell>
                      <TableCell className="font-medium">{u.company_name}</TableCell>
                      <TableCell>
                        <Select
                          value={u.role}
                          onValueChange={async (newRole) => {
                            const { error } = await supabase.from("company_users").update({ role: newRole } as any).eq("id", u.id);
                            if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
                            toast({ title: "Role updated" });
                            loadData();
                          }}
                        >
                          <SelectTrigger className="w-32 h-8"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["founder", "admin", "accountant", "hr", "project_manager", "finance", "viewer", "auditor", "employee"].map(r => (
                              <SelectItem key={r} value={r} className="capitalize">{r.replace("_", " ")}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>{statusBadge(u.approval_status)}</TableCell>
                      <TableCell>
                        <Badge variant={u.is_active ? "default" : "destructive"}>
                          {u.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={u.onboarding_completed ? "default" : "outline"}>
                          {u.onboarding_completed ? "Yes" : "No"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(u.created_at), "dd MMM yyyy")}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {u.approval_status === "pending" && (
                            <Button size="sm" variant="ghost" className="text-primary" onClick={async () => {
                              await supabase.from("company_users").update({ approval_status: "approved" } as any).eq("id", u.id);
                              toast({ title: "User approved" });
                              loadData();
                            }}>
                              <CheckCircle className="h-4 w-4 mr-1" /> Approve
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className={u.is_active ? "text-destructive" : "text-primary"}
                            onClick={async () => {
                              await supabase.from("company_users").update({ is_active: !u.is_active }).eq("id", u.id);
                              toast({ title: u.is_active ? "User deactivated" : "User reactivated" });
                              loadData();
                            }}
                          >
                            {u.is_active ? <><XCircle className="h-4 w-4 mr-1" /> Deactivate</> : <><CheckCircle className="h-4 w-4 mr-1" /> Reactivate</>}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {allUsers.length === 0 && (
                    <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No users registered yet.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* STAKEHOLDERS TAB */}
        <TabsContent value="stakeholders">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">Manage stakeholder registrations and invite new stakeholders</p>
            <Suspense fallback={null}>
              <InviteStakeholderDialog onSuccess={loadData} />
            </Suspense>
          </div>
          <Suspense fallback={<div className="py-8 text-center text-muted-foreground">Loading...</div>}>
            <StakeholderRegistrations onRefresh={loadData} />
          </Suspense>
        </TabsContent>

        {/* SUBSCRIPTIONS TAB */}
        <TabsContent value="subscriptions">
          <Suspense fallback={<div className="py-8 text-center text-muted-foreground">Loading...</div>}>
            <SubscriptionManager />
          </Suspense>
        </TabsContent>

        {/* USAGE & ANALYTICS TAB */}
        <TabsContent value="usage">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Active Companies (30d)</CardTitle></CardHeader>
                <CardContent><p className="text-2xl font-bold">{usageSummary.filter(u => u.actions_30d > 0).length}</p></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Actions (30d)</CardTitle></CardHeader>
                <CardContent><p className="text-2xl font-bold">{usageSummary.reduce((s, u) => s + u.actions_30d, 0).toLocaleString()}</p></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Dormant Companies</CardTitle></CardHeader>
                <CardContent><p className="text-2xl font-bold text-destructive">{usageSummary.filter(u => u.actions_30d === 0).length}</p></CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><Activity className="h-4 w-4" />Company Usage — Last 30 Days</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Company</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Active Users</TableHead>
                      <TableHead>Max Users</TableHead>
                      <TableHead>Actions (30d)</TableHead>
                      <TableHead>Last Activity</TableHead>
                      <TableHead>Health</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {usageSummary
                      .sort((a, b) => b.actions_30d - a.actions_30d)
                      .map(u => (
                        <TableRow key={u.company_id}>
                          <TableCell className="font-medium">{u.company_name}</TableCell>
                          <TableCell>{statusBadge(u.onboarding_status)}</TableCell>
                          <TableCell className="font-mono">{u.active_users}</TableCell>
                          <TableCell className="font-mono">{u.max_users}</TableCell>
                          <TableCell className="font-mono">{u.actions_30d}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {u.last_activity ? format(new Date(u.last_activity), "dd MMM, HH:mm") : "Never"}
                          </TableCell>
                          <TableCell>
                            <Badge variant={u.actions_30d > 50 ? "default" : u.actions_30d > 10 ? "secondary" : "destructive"}>
                              {u.actions_30d > 50 ? "Active" : u.actions_30d > 10 ? "Low" : "Dormant"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    {usageSummary.length === 0 && (
                      <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No usage data yet.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* PROGRAMS */}
        <TabsContent value="programs">
          <div className="flex justify-end mb-4">
            <Dialog open={programOpen} onOpenChange={setProgramOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> New Program</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create Program</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-2">
                  <div className="space-y-2"><Label>Program Name *</Label><Input value={newProgram.name} onChange={e => setNewProgram(p => ({ ...p, name: e.target.value }))} required /></div>
                  <div className="space-y-2"><Label>Organization *</Label><Input value={newProgram.organization_name} onChange={e => setNewProgram(p => ({ ...p, organization_name: e.target.value }))} required /></div>
                  <div className="space-y-2">
                    <Label>Type</Label>
                    <Select value={newProgram.program_type} onValueChange={v => setNewProgram(p => ({ ...p, program_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="incubation">Incubation</SelectItem>
                        <SelectItem value="acceleration">Acceleration</SelectItem>
                        <SelectItem value="funding">Funding</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>Description</Label><Textarea value={newProgram.description} onChange={e => setNewProgram(p => ({ ...p, description: e.target.value }))} /></div>
                  <Button className="w-full" onClick={createProgram} disabled={!newProgram.name || !newProgram.organization_name}>Create</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Organization</TableHead><TableHead>Type</TableHead><TableHead>Status</TableHead><TableHead>Created</TableHead></TableRow></TableHeader>
            <TableBody>
              {programs.map(p => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell>{p.organization_name}</TableCell>
                  <TableCell><Badge variant="outline" className="capitalize">{p.program_type}</Badge></TableCell>
                  <TableCell><Badge className="capitalize">{p.status}</Badge></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{format(new Date(p.created_at), "dd MMM yyyy")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        {/* POLICIES */}
        <TabsContent value="policies">
          <div className="flex justify-end mb-4">
            <Dialog open={policyOpen} onOpenChange={setPolicyOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> New Policy Version</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create Policy Version</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label>Policy Type</Label>
                    <Select value={newPolicy.policy_type} onValueChange={v => setNewPolicy(p => ({ ...p, policy_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="terms_of_use">Terms of Use</SelectItem>
                        <SelectItem value="privacy_policy">Privacy Policy</SelectItem>
                        <SelectItem value="data_retention">Data Retention</SelectItem>
                        <SelectItem value="data_sharing_consent">Data Sharing Consent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>Version *</Label><Input placeholder="2.0" value={newPolicy.version} onChange={e => setNewPolicy(p => ({ ...p, version: e.target.value }))} required /></div>
                  <div className="space-y-2"><Label>Title *</Label><Input value={newPolicy.title} onChange={e => setNewPolicy(p => ({ ...p, title: e.target.value }))} required /></div>
                  <div className="space-y-2"><Label>Content *</Label><Textarea value={newPolicy.content} onChange={e => setNewPolicy(p => ({ ...p, content: e.target.value }))} rows={6} required /></div>
                  <Button className="w-full" onClick={createPolicy} disabled={!newPolicy.version || !newPolicy.title || !newPolicy.content}>Publish</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <Table>
            <TableHeader><TableRow><TableHead>Type</TableHead><TableHead>Version</TableHead><TableHead>Title</TableHead><TableHead>Current</TableHead><TableHead>Created</TableHead></TableRow></TableHeader>
            <TableBody>
              {policies.map(p => (
                <TableRow key={p.id}>
                  <TableCell className="capitalize">{p.policy_type.replace(/_/g, " ")}</TableCell>
                  <TableCell><Badge variant="outline">v{p.version}</Badge></TableCell>
                  <TableCell className="font-medium">{p.title}</TableCell>
                  <TableCell>{p.is_current ? <Badge>Current</Badge> : <Badge variant="secondary">Old</Badge>}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{format(new Date(p.created_at), "dd MMM yyyy")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        {/* AUDIT */}
        <TabsContent value="audit">
          {auditLogs.length === 0 ? (
            <EmptyState icon={ScrollText} title="No audit logs" description="Audit events will appear here." />
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>Action</TableHead><TableHead>Entity</TableHead><TableHead>User</TableHead><TableHead>When</TableHead></TableRow></TableHeader>
              <TableBody>
                {auditLogs.map(l => (
                  <TableRow key={l.id}>
                    <TableCell><Badge variant="outline">{l.action}</Badge></TableCell>
                    <TableCell className="text-sm">{l.entity_type} / {l.entity_id?.slice(0, 8) || "—"}</TableCell>
                    <TableCell className="font-mono text-xs">{l.actor_user_id?.slice(0, 8) || "system"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{format(new Date(l.created_at), "dd MMM HH:mm")}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        {/* SETTINGS */}
        <TabsContent value="settings">
          <Card>
            <CardHeader><CardTitle className="text-base">Platform Settings</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {settings.map(s => (
                <div key={s.key} className="flex items-center gap-4">
                  <div className="flex-1">
                    <Label className="font-medium capitalize">{s.key.replace(/_/g, " ")}</Label>
                    <p className="text-xs text-muted-foreground">{s.description}</p>
                  </div>
                  <Input
                    className="w-40"
                    value={s.value}
                    onChange={e => setSettings(prev => prev.map(p => p.key === s.key ? { ...p, value: e.target.value } : p))}
                    onBlur={() => updateSetting(s.key, s.value)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
