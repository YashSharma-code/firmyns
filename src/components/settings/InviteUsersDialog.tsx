import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { UserPlus, Send, X, Loader2 } from "lucide-react";

export default function InviteUsersDialog() {
  const [open, setOpen] = useState(false);
  const [emails, setEmails] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Array<{ email: string; status: string; error?: string }>>([]);
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();

  const addEmail = () => {
    const trimmed = input.trim().toLowerCase();
    if (trimmed && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && !emails.includes(trimmed)) {
      setEmails([...emails, trimmed]);
      setInput("");
    }
  };

  const removeEmail = (email: string) => setEmails(emails.filter((e) => e !== email));

  const handleSubmit = async () => {
    if (emails.length === 0) return;
    setLoading(true);
    setResults([]);
    try {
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
          body: JSON.stringify({ emails, company_id: company?.id }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send invites");
      setResults(data.results || []);
      const successCount = (data.results || []).filter(
        (r: any) => r.status === "invited" || r.status === "added_existing",
      ).length;
      toast({ title: `${successCount} invite(s) sent!`, description: "Users will receive an email to join." });
      if (successCount === emails.length) {
        setTimeout(() => { setOpen(false); setEmails([]); setResults([]); }, 2000);
      }
    } catch (err: any) {
      toast({ title: "Invite failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <UserPlus className="h-4 w-4" /> Invite Team
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite Team Members</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Email addresses (max 10)</Label>
            <div className="flex gap-2">
              <Input
                type="email"
                placeholder="colleague@company.com"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addEmail())}
                disabled={emails.length >= 10}
              />
              <Button type="button" size="sm" onClick={addEmail} disabled={emails.length >= 10}>
                Add
              </Button>
            </div>
          </div>

          {emails.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {emails.map((email) => (
                <Badge key={email} variant="secondary" className="gap-1 pl-2">
                  {email}
                  <button onClick={() => removeEmail(email)} className="hover:text-destructive">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}

          {results.length > 0 && (
            <div className="space-y-1 text-sm">
              {results.map((r) => (
                <div key={r.email} className="flex items-center gap-2">
                  <span className={r.status === "error" ? "text-destructive" : "text-green-600"}>
                    {r.status === "invited" ? "✓" : r.status === "added_existing" ? "✓" : "✗"}
                  </span>
                  <span>{r.email}</span>
                  {r.error && <span className="text-muted-foreground">— {r.error}</span>}
                </div>
              ))}
            </div>
          )}

          <Button onClick={handleSubmit} disabled={loading || emails.length === 0} className="w-full gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {loading ? "Sending..." : `Send ${emails.length} Invite(s)`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
