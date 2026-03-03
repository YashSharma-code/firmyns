import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, UserPlus, Shield, Clock, Eye, Upload, CheckCircle, Pencil, Lock, Users, ScrollText, ToggleLeft } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import type { Database, Tables } from "@/integrations/supabase/types";

const ROLE_LABELS: Record<string, string> = {
  founder: "Super Admin (Founder)",
  admin: "Admin (Co-founder)",
  finance: "Finance Manager",
  hr: "HR Manager",
  project_manager: "Project/CSR Manager",
  employee: "Employee",
  auditor: "Auditor (Read-only)",
  investor: "Investor (Limited read-only)",
  csr_grantor: "CSR Grantor/Incubator",
  accountant: "Accountant",
  vendor: "Vendor",
  viewer: "Viewer",
};

const ROLE_OPTIONS = [
  "admin", "finance", "hr", "project_manager", "employee",
  "auditor", "investor", "csr_grantor", "accountant", "vendor", "viewer",
];

const PERMISSION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  can_read: Eye,
  can_create: Upload,
  can_approve: CheckCircle,
  can_export: Lock,
};

const SCOPE_TYPES = [
  { value: "project", label: "Project" },
  { value: "financial_year", label: "Financial Year" },
  { value: "funding_round", label: "Funding Round" },
];

export default function TeamAccessTab() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { role: myRole } = usePermissions();
  const { toast } = useToast();
  const isAdmin = myRole === "founder" || myRole === "admin";

  const [members, setMembers] = useState<Tables<"company_users">[]>([]);
  const [invitations, setInvitations] = useState<Tables<"invitations">[]>([]);
  const [scopedAccess, setScopedAccess] = useState<Tables<"scoped_access">[]>([]);
  const [activityLog, setActivityLog] = useState<Tables<"activity_log">[]>([]);
  const [permissions, setPermissions] = useState<Tables<"module_permissions">[]>([]);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [moduleOverrides, setModuleOverrides] = useState<any[]>([]);
  const [overrideUserId, setOverrideUserId] = useState("");

  // Invite form
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("employee");

  // Scope form
  const [scopeOpen, setScopeOpen] = useState(false);
  const [scopeUserId, setScopeUserId] = useState("");
  const [scopeType, setScopeType] = useState("project");
  const [scopeValue, setScopeValue] = useState("");

  // Edit role
  const [editMemberId, setEditMemberId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState("");

  const loadData = useCallback(async () => {
    if (!company) return;
    const [cu, inv, sa, al, mp, proj, ov] = await Promise.all([
      supabase.from("company_users").select("*").eq("company_id", company.id),
      supabase.from("invitations").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("scoped_access").select("*").eq("company_id", company.id),
      supabase.from("activity_log").select("*").eq("company_id", company.id).order("created_at", { ascending: false }).limit(50),
      supabase.from("module_permissions").select("*").order("role, module"),
      supabase.from("projects").select("id, name").eq("company_id", company.id),
      supabase.from("user_module_overrides").select("*").eq("company_id", company.id),
    ]);
    setMembers(cu.data ?? []);
    setInvitations(inv.data ?? []);
    setScopedAccess(sa.data ?? []);
    setActivityLog(al.data ?? []);
    setPermissions(mp.data ?? []);
    setProjects(proj.data ?? []);
    setModuleOverrides(ov.data ?? []);
  }, [company]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !user) return;
    const { error } = await supabase.from("invitations").insert({
      company_id: company.id,
      email: inviteEmail.toLowerCase().trim(),
      role: inviteRole as Database["public"]["Enums"]["app_role"],
      invited_by: user.id,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Invitation sent", description: `Invited ${inviteEmail} as ${ROLE_LABELS[inviteRole]}` });
    setInviteEmail("");
    setInviteRole("employee");
    setInviteOpen(false);
    loadData();
  };

  const handleRoleChange = async (memberId: string, userId: string, newRole: string) => {
    if (!company) return;
    // Prevent changing own role if founder
    if (userId === user?.id && myRole === "founder") {
      toast({ title: "Cannot change own role", variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("company_users")
      .update({ role: newRole as Database["public"]["Enums"]["app_role"] })
      .eq("id", memberId);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Role updated" });
    setEditMemberId(null);
    loadData();
  };

  const handleDeactivate = async (memberId: string, isActive: boolean) => {
    const { error } = await supabase.from("company_users")
      .update({ is_active: !isActive })
      .eq("id", memberId);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: isActive ? "User deactivated" : "User reactivated" });
    loadData();
  };

  const handleAddScope = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !user) return;
    const { error } = await supabase.from("scoped_access").insert({
      company_id: company.id,
      user_id: scopeUserId,
      scope_type: scopeType,
      scope_value: scopeValue,
      created_by: user.id,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Scope added" });
    setScopeOpen(false);
    setScopeUserId("");
    setScopeValue("");
    loadData();
  };

  const handleRevokeInvite = async (id: string) => {
    await supabase.from("invitations").update({ status: "revoked" }).eq("id", id);
    toast({ title: "Invitation revoked" });
    loadData();
  };

  const handleRemoveScope = async (id: string) => {
    await supabase.from("scoped_access").delete().eq("id", id);
    toast({ title: "Scope removed" });
    loadData();
  };

  const handleApproval = async (memberId: string, status: "approved" | "rejected") => {
    const { error } = await supabase.from("company_users")
      .update({ approval_status: status } as any)
      .eq("id", memberId);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: status === "approved" ? "User approved" : "User rejected" });
    loadData();
  };

  const handleOverrideToggle = async (userId: string, module: string, action: string, value: boolean | null) => {
    if (!company || !user) return;
    const existing = moduleOverrides.find(o => o.user_id === userId && o.module === module);
    if (existing) {
      const { error } = await supabase.from("user_module_overrides")
        .update({ [action]: value } as any)
        .eq("id", existing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    } else {
      const { error } = await supabase.from("user_module_overrides").insert({
        company_id: company.id,
        user_id: userId,
        module,
        [action]: value,
        created_by: user.id,
      } as any);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    }
    loadData();
  };

  // Group permissions by role for the matrix view
  const permissionsByRole = ROLE_OPTIONS.reduce((acc, role) => {
    acc[role] = permissions.filter(p => p.role === role);
    return acc;
  }, {} as Record<string, Tables<"module_permissions">[]>);

  const allModules = [...new Set(permissions.map(p => p.module))].sort();

  const roleBadgeVariant = (role: string) => {
    if (role === "founder") return "default";
    if (role === "admin") return "default";
    if (role === "auditor" || role === "investor" || role === "csr_grantor") return "secondary";
    return "outline";
  };

  return (
    <Tabs defaultValue="members">
      <TabsList className="flex flex-wrap h-auto gap-1">
        <TabsTrigger value="members"><Users className="h-3.5 w-3.5 mr-1" />Members</TabsTrigger>
        <TabsTrigger value="invitations"><UserPlus className="h-3.5 w-3.5 mr-1" />Invitations ({invitations.filter(i => i.status === "pending").length})</TabsTrigger>
        <TabsTrigger value="overrides"><ToggleLeft className="h-3.5 w-3.5 mr-1" />Module Overrides</TabsTrigger>
        <TabsTrigger value="permissions"><Shield className="h-3.5 w-3.5 mr-1" />Permission Matrix</TabsTrigger>
        <TabsTrigger value="scoped"><Lock className="h-3.5 w-3.5 mr-1" />Scoped Access</TabsTrigger>
        <TabsTrigger value="activity"><ScrollText className="h-3.5 w-3.5 mr-1" />Activity Log</TabsTrigger>
      </TabsList>

      {/* MEMBERS */}
      <TabsContent value="members" className="mt-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-muted-foreground">Team Members ({members.length})</h3>
          {isAdmin && (
            <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline"><UserPlus className="h-4 w-4 mr-1" /> Invite User</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Invite Team Member</DialogTitle></DialogHeader>
                <form onSubmit={handleInvite} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label>Email Address *</Label>
                    <Input type="email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="user@company.com" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Role *</Label>
                    <Select value={inviteRole} onValueChange={setInviteRole}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {ROLE_OPTIONS.map(r => (
                          <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
                    <p className="font-medium mb-1">Role Preview:</p>
                    <p>{getRoleDescription(inviteRole)}</p>
                  </div>
                  <Button type="submit" className="w-full" disabled={!inviteEmail}>Send Invitation</Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                   <TableHead>Role</TableHead>
                   <TableHead>Status</TableHead>
                   <TableHead>Approval</TableHead>
                   <TableHead>Scopes</TableHead>
                   {isAdmin && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map(m => {
                  const memberScopes = scopedAccess.filter(s => s.user_id === m.user_id);
                  return (
                    <TableRow key={m.id}>
                      <TableCell className="font-mono text-xs">{m.user_id.slice(0, 8)}…</TableCell>
                      <TableCell>
                        {editMemberId === m.id ? (
                          <div className="flex items-center gap-2">
                            <Select value={editRole} onValueChange={setEditRole}>
                              <SelectTrigger className="h-8 w-40"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {ROLE_OPTIONS.map(r => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}
                              </SelectContent>
                            </Select>
                            <Button size="sm" variant="ghost" onClick={() => handleRoleChange(m.id, m.user_id, editRole)}>Save</Button>
                            <Button size="sm" variant="ghost" onClick={() => setEditMemberId(null)}>Cancel</Button>
                          </div>
                        ) : (
                          <Badge variant={roleBadgeVariant(m.role)} className="capitalize">{ROLE_LABELS[m.role] || m.role}</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={m.is_active ? "default" : "secondary"}>{m.is_active ? "Active" : "Inactive"}</Badge>
                      </TableCell>
                      <TableCell>
                        {(() => {
                          const status = (m as any).approval_status || "approved";
                          if (status === "pending") return (
                            <div className="flex items-center gap-1">
                              <Badge variant="outline" className="text-amber-600 border-amber-300">Pending</Badge>
                              {isAdmin && (
                                <>
                                  <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => handleApproval(m.id, "approved")}>Approve</Button>
                                  <Button size="sm" variant="ghost" className="h-6 text-xs text-destructive" onClick={() => handleApproval(m.id, "rejected")}>Reject</Button>
                                </>
                              )}
                            </div>
                          );
                          if (status === "rejected") return <Badge variant="destructive">Rejected</Badge>;
                          return <Badge variant="secondary">Approved</Badge>;
                        })()}
                      </TableCell>
                      <TableCell>
                        {memberScopes.length === 0 ? (
                          <span className="text-xs text-muted-foreground">Full access</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {memberScopes.map(s => (
                              <Badge key={s.id} variant="outline" className="text-xs">
                                {s.scope_type}: {s.scope_value}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </TableCell>
                      {isAdmin && (
                        <TableCell>
                          <div className="flex gap-1">
                            {m.role !== "founder" && (
                              <>
                                <Button size="sm" variant="ghost" onClick={() => { setEditMemberId(m.id); setEditRole(m.role); }}>
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => handleDeactivate(m.id, m.is_active)}>
                                  {m.is_active ? "Deactivate" : "Reactivate"}
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>

      {/* INVITATIONS */}
      <TabsContent value="invitations" className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pending & Past Invitations</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Sent</TableHead>
                  {isAdmin && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations.map(inv => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-medium">{inv.email}</TableCell>
                    <TableCell><Badge variant="outline" className="capitalize">{ROLE_LABELS[inv.role] || inv.role}</Badge></TableCell>
                    <TableCell>
                      <Badge variant={inv.status === "pending" ? "default" : inv.status === "accepted" ? "secondary" : "destructive"}>
                        {inv.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{new Date(inv.created_at).toLocaleDateString()}</TableCell>
                    {isAdmin && (
                      <TableCell>
                        {inv.status === "pending" && (
                          <Button size="sm" variant="ghost" onClick={() => handleRevokeInvite(inv.id)}>Revoke</Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
                {invitations.length === 0 && (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">No invitations yet</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>

      {/* MODULE OVERRIDES */}
      <TabsContent value="overrides" className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Per-User Module Overrides</CardTitle>
            <p className="text-sm text-muted-foreground">Override base role permissions for individual team members. NULL (unchecked) = inherit from role.</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Select Team Member</Label>
                <Select value={overrideUserId} onValueChange={setOverrideUserId}>
                  <SelectTrigger><SelectValue placeholder="Choose a member" /></SelectTrigger>
                  <SelectContent>
                    {members.filter(m => m.role !== "founder" && m.role !== "admin").map(m => (
                      <SelectItem key={m.user_id} value={m.user_id}>
                        {m.user_id.slice(0, 8)}… ({ROLE_LABELS[m.role] || m.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {overrideUserId && (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Module</TableHead>
                        <TableHead className="text-center">Read</TableHead>
                        <TableHead className="text-center">Create</TableHead>
                        <TableHead className="text-center">Approve</TableHead>
                        <TableHead className="text-center">Export</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allModules.map(mod => {
                        const member = members.find(m => m.user_id === overrideUserId);
                        const basePerm = member ? permissionsByRole[member.role]?.find(p => p.module === mod) : null;
                        const override = moduleOverrides.find(o => o.user_id === overrideUserId && o.module === mod);
                        const actions = ["can_read", "can_create", "can_approve", "can_export"] as const;
                        return (
                          <TableRow key={mod}>
                            <TableCell className="font-medium capitalize text-xs">{mod.replace("-", " ")}</TableCell>
                            {actions.map(action => {
                              const baseVal = basePerm ? (basePerm as any)[action] : false;
                              const overrideVal = override ? override[action] : null;
                              const effectiveVal = overrideVal !== null ? overrideVal : baseVal;
                              return (
                                <TableCell key={action} className="text-center">
                                  <div className="flex flex-col items-center gap-0.5">
                                    <Checkbox
                                      checked={effectiveVal}
                                      disabled={!isAdmin}
                                      onCheckedChange={(checked) => {
                                        const newVal = checked === baseVal ? null : (checked as boolean);
                                        handleOverrideToggle(overrideUserId, mod, action, newVal);
                                      }}
                                    />
                                    {overrideVal !== null && (
                                      <span className="text-[10px] text-primary font-medium">override</span>
                                    )}
                                  </div>
                                </TableCell>
                              );
                            })}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* PERMISSION MATRIX */}
      <TabsContent value="permissions" className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Permission Matrix (Read-only)</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky left-0 bg-background z-10">Module</TableHead>
                  {ROLE_OPTIONS.map(r => (
                    <TableHead key={r} className="text-center text-xs whitespace-nowrap">{ROLE_LABELS[r]?.split(" ")[0]}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {allModules.map(mod => (
                  <TableRow key={mod}>
                    <TableCell className="sticky left-0 bg-background z-10 font-medium capitalize text-xs">{mod.replace("-", " ")}</TableCell>
                    {ROLE_OPTIONS.map(role => {
                      const perm = permissionsByRole[role]?.find(p => p.module === mod);
                      if (!perm) return <TableCell key={role} className="text-center text-muted-foreground text-xs">—</TableCell>;
                      return (
                        <TableCell key={role} className="text-center">
                          <div className="flex justify-center gap-0.5">
                            {perm.can_read && <span title="Read" className="inline-block h-2 w-2 rounded-full bg-emerald-500" />}
                            {perm.can_create && <span title="Create" className="inline-block h-2 w-2 rounded-full bg-blue-500" />}
                            {perm.can_approve && <span title="Approve" className="inline-block h-2 w-2 rounded-full bg-amber-500" />}
                            {perm.can_export && <span title="Export" className="inline-block h-2 w-2 rounded-full bg-purple-500" />}
                          </div>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="flex gap-4 p-3 text-xs text-muted-foreground border-t">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Read</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-500" /> Create</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> Approve</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-purple-500" /> Export</span>
            </div>
          </CardContent>
        </Card>
        <Card className="mt-4">
          <CardHeader><CardTitle className="text-base">Security Rules</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><Lock className="h-4 w-4 text-destructive" /> Audit log cannot be edited or deleted</li>
              <li className="flex items-center gap-2"><Lock className="h-4 w-4 text-destructive" /> Cap table editable only by Super Admin (Founder)</li>
              <li className="flex items-center gap-2"><Lock className="h-4 w-4 text-destructive" /> Technology & IP accessible only to Founder, Admin, Investor</li>
              <li className="flex items-center gap-2"><Lock className="h-4 w-4 text-destructive" /> Payroll visible only to HR Manager + Founder</li>
              <li className="flex items-center gap-2"><Shield className="h-4 w-4 text-primary" /> All actions are tracked in the activity log</li>
            </ul>
          </CardContent>
        </Card>
      </TabsContent>

      {/* SCOPED ACCESS */}
      <TabsContent value="scoped" className="mt-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-muted-foreground">Scoped Access Restrictions</h3>
          {isAdmin && (
            <Dialog open={scopeOpen} onOpenChange={setScopeOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline"><Plus className="h-4 w-4 mr-1" /> Add Scope</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Scoped Access</DialogTitle></DialogHeader>
                <form onSubmit={handleAddScope} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label>User *</Label>
                    <Select value={scopeUserId} onValueChange={setScopeUserId}>
                      <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                      <SelectContent>
                        {members.filter(m => m.role !== "founder").map(m => (
                          <SelectItem key={m.user_id} value={m.user_id}>{m.user_id.slice(0, 8)}… ({ROLE_LABELS[m.role] || m.role})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Scope Type *</Label>
                    <Select value={scopeType} onValueChange={setScopeType}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {SCOPE_TYPES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Scope Value *</Label>
                    {scopeType === "project" ? (
                      <Select value={scopeValue} onValueChange={setScopeValue}>
                        <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                        <SelectContent>
                          {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input value={scopeValue} onChange={e => setScopeValue(e.target.value)} placeholder={scopeType === "financial_year" ? "2025-26" : "Round name or ID"} required />
                    )}
                  </div>
                  <Button type="submit" className="w-full" disabled={!scopeUserId || !scopeValue}>Add Scope</Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Scope Type</TableHead>
                  <TableHead>Scope Value</TableHead>
                  {isAdmin && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {scopedAccess.map(s => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-xs">{s.user_id.slice(0, 8)}…</TableCell>
                    <TableCell><Badge variant="outline" className="capitalize">{s.scope_type.replace("_", " ")}</Badge></TableCell>
                    <TableCell className="text-sm">
                      {s.scope_type === "project"
                        ? projects.find(p => p.id === s.scope_value)?.name || s.scope_value.slice(0, 8) + "…"
                        : s.scope_value
                      }
                    </TableCell>
                    {isAdmin && (
                      <TableCell>
                        <Button size="sm" variant="ghost" onClick={() => handleRemoveScope(s.id)}>Remove</Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
                {scopedAccess.length === 0 && (
                  <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-6">No scoped restrictions — all users have full company access</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>

      {/* ACTIVITY LOG */}
      <TabsContent value="activity" className="mt-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Recent Activity</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activityLog.map(log => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{log.user_id.slice(0, 8)}…</TableCell>
                    <TableCell>
                      <Badge variant={
                        log.action === "deleted" ? "destructive" :
                        log.action === "approved" ? "default" :
                        "outline"
                      } className="capitalize">{log.action}</Badge>
                    </TableCell>
                    <TableCell className="text-xs capitalize">{log.entity_type}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{log.entity_label || "—"}</TableCell>
                  </TableRow>
                ))}
                {activityLog.length === 0 && (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">No activity recorded yet</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}

function getRoleDescription(role: string): string {
  const descriptions: Record<string, string> = {
    admin: "All operational modules except ownership changes (cap table, vesting).",
    finance: "Finance, GST, payroll processing, vendors, procurement, sales, compliance.",
    hr: "Employees, payroll inputs, travel & claims, contracts, compliance.",
    project_manager: "Projects, milestones, UC/SOE, vendor bills (project scope), procurement, assets.",
    employee: "Submit expenses and travel claims, upload documents. Limited view access.",
    auditor: "Read-only access to finance, compliance, reports, procurement, payroll, and audit logs.",
    investor: "Read-only access to readiness score, financial summary, cap table, data room, reports, and technology/IP.",
    csr_grantor: "Read-only project progress, milestone utilization, employment tracking, UC/SOE, and reports.",
    accountant: "Finance, procurement, payroll processing, vendors, sales, compliance, leases.",
    vendor: "Limited access to procurement and document uploads.",
    viewer: "Read-only access to overview, projects, finance, sales, procurement, compliance, documents, reports.",
  };
  return descriptions[role] || "Standard access.";
}
