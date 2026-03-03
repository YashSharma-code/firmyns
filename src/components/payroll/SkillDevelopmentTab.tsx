import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Plus, GraduationCap, Users, Trash2, IndianRupee } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";
import type { SkillProgramWithJoins, SkillProgramParticipantWithJoins, ProjectSummary } from "@/types/domain";

interface EmployeeOption {
  id: string;
  name: string;
  designation: string | null;
  status: string;
}

interface Props {
  companyId?: string;
  employees: EmployeeOption[];
  projects: ProjectSummary[];
}

export default function SkillDevelopmentTab({ companyId, employees, projects }: Props) {
  const { toast } = useToast();
  const [programs, setPrograms] = useState<SkillProgramWithJoins[]>([]);
  const [open, setOpen] = useState(false);
  const [participantOpen, setParticipantOpen] = useState<string | null>(null);
  const [form, setForm] = useState({ program_name: "", description: "", project_id: "", start_date: "", end_date: "", trainer_name: "", training_provider: "", budget_allocated: "", status: "planned" });
  const [partForm, setPartForm] = useState({ employee_id: "", pre_assessment_score: "", post_assessment_score: "" });

  const fetchPrograms = async () => {
    if (!companyId) return;
    const { data } = await supabase
      .from("skill_development_programs")
      .select("*")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false });
    
    const programsWithParticipants = await Promise.all((data ?? []).map(async (prog) => {
      const { data: parts } = await supabase
        .from("skill_program_participants")
        .select("*, employee:employees(name)")
        .eq("program_id", prog.id);
      return { ...prog, participants: (parts ?? []) as unknown as SkillProgramParticipantWithJoins[] } as SkillProgramWithJoins;
    }));
    setPrograms(programsWithParticipants);
  };

  useEffect(() => { fetchPrograms(); }, [companyId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;
    const { error } = await supabase.from("skill_development_programs").insert({
      company_id: companyId,
      program_name: form.program_name,
      description: form.description || null,
      project_id: form.project_id || null,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      trainer_name: form.trainer_name || null,
      training_provider: form.training_provider || null,
      budget_allocated: Number(form.budget_allocated) || 0,
      status: form.status,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Program created" });
    setForm({ program_name: "", description: "", project_id: "", start_date: "", end_date: "", trainer_name: "", training_provider: "", budget_allocated: "", status: "planned" });
    setOpen(false);
    fetchPrograms();
  };

  const handleAddParticipant = async (programId: string) => {
    if (!companyId || !partForm.employee_id) return;
    const { error } = await supabase.from("skill_program_participants").insert({
      program_id: programId,
      employee_id: partForm.employee_id,
      company_id: companyId,
      pre_assessment_score: Number(partForm.pre_assessment_score) || null,
      post_assessment_score: Number(partForm.post_assessment_score) || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Participant added" });
    setPartForm({ employee_id: "", pre_assessment_score: "", post_assessment_score: "" });
    setParticipantOpen(null);
    fetchPrograms();
  };

  const updateParticipantStatus = async (id: string, status: string) => {
    await supabase.from("skill_program_participants").update({
      completion_status: status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
    }).eq("id", id);
    toast({ title: "Status updated" });
    fetchPrograms();
  };

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Training & skill development programs linked to projects</p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Program</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Create Skill Development Program</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 pt-2">
              <div className="space-y-2"><Label>Program Name *</Label><Input value={form.program_name} onChange={e => setForm(f => ({ ...f, program_name: e.target.value }))} required /></div>
              <div className="space-y-2"><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Linked Project</Label>
                  <Select value={form.project_id} onValueChange={v => setForm(f => ({ ...f, project_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                    <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="planned">Planned</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
                <div className="space-y-2"><Label>End Date</Label><Input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Trainer Name</Label><Input value={form.trainer_name} onChange={e => setForm(f => ({ ...f, trainer_name: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Training Provider</Label><Input value={form.training_provider} onChange={e => setForm(f => ({ ...f, training_provider: e.target.value }))} /></div>
              </div>
              <div className="space-y-2"><Label>Budget Allocated (₹)</Label><Input type="number" value={form.budget_allocated} onChange={e => setForm(f => ({ ...f, budget_allocated: e.target.value }))} /></div>
              <Button type="submit" className="w-full" disabled={!form.program_name}>Create Program</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {programs.length === 0 ? (
        <EmptyState icon={GraduationCap} title="No programs yet" description="Create a skill development program to track training." actionLabel="Add Program" onAction={() => setOpen(true)} />
      ) : (
        <div className="space-y-4">
          {programs.map(prog => {
            const project = projects.find(p => p.id === prog.project_id);
            const completed = prog.participants?.filter(p => p.completion_status === "completed").length || 0;
            const total = prog.participants?.length || 0;
            return (
              <Card key={prog.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm flex items-center gap-2">
                        <GraduationCap className="h-4 w-4" />
                        {prog.program_name}
                        <Badge variant={prog.status === "completed" ? "default" : prog.status === "in_progress" ? "secondary" : "outline"} className="capitalize text-[10px]">
                          {prog.status?.replace("_", " ")}
                        </Badge>
                      </CardTitle>
                      <p className="text-xs text-muted-foreground mt-1">
                        {project ? `Project: ${project.name}` : "General"} 
                        {prog.trainer_name && ` • Trainer: ${prog.trainer_name}`}
                        {prog.budget_allocated > 0 && ` • Budget: ${fmt(prog.budget_allocated)}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">{completed}/{total} completed</Badge>
                      <Dialog open={participantOpen === prog.id} onOpenChange={o => setParticipantOpen(o ? prog.id : null)}>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="outline"><Plus className="h-3.5 w-3.5 mr-1" /> Add Participant</Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader><DialogTitle>Add Participant</DialogTitle></DialogHeader>
                          <div className="space-y-4 pt-2">
                            <div className="space-y-2">
                              <Label>Employee *</Label>
                              <Select value={partForm.employee_id} onValueChange={v => setPartForm(f => ({ ...f, employee_id: v }))}>
                                <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                                <SelectContent>
                                  {employees.filter(e => e.status === "active").map(e => (
                                    <SelectItem key={e.id} value={e.id}>{e.name} {e.designation ? `(${e.designation})` : ""}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-2"><Label>Pre-Assessment Score</Label><Input type="number" value={partForm.pre_assessment_score} onChange={e => setPartForm(f => ({ ...f, pre_assessment_score: e.target.value }))} placeholder="0-100" /></div>
                              <div className="space-y-2"><Label>Post-Assessment Score</Label><Input type="number" value={partForm.post_assessment_score} onChange={e => setPartForm(f => ({ ...f, post_assessment_score: e.target.value }))} placeholder="0-100" /></div>
                            </div>
                            <Button onClick={() => handleAddParticipant(prog.id)} className="w-full" disabled={!partForm.employee_id}>Add Participant</Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                </CardHeader>
                {total > 0 && (
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Employee</TableHead>
                          <TableHead>Pre-Score</TableHead>
                          <TableHead>Post-Score</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {prog.participants?.map((p) => (
                          <TableRow key={p.id}>
                            <TableCell className="font-medium text-sm">{p.employee?.name || "—"}</TableCell>
                            <TableCell className="font-mono text-sm">{p.pre_assessment_score ?? "—"}</TableCell>
                            <TableCell className="font-mono text-sm">{p.post_assessment_score ?? "—"}</TableCell>
                            <TableCell>
                              <Badge variant={p.completion_status === "completed" ? "default" : "secondary"} className="capitalize text-[10px]">
                                {p.completion_status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {p.completion_status !== "completed" && (
                                <Button variant="ghost" size="sm" className="text-xs" onClick={() => updateParticipantStatus(p.id, "completed")}>Mark Complete</Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
