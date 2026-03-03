import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Linkedin, Mail, Phone, Briefcase, GraduationCap } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";

interface FounderProfile {
  id: string;
  full_name: string;
  title: string | null;
  role_category: string;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  photo_url: string | null;
  domain_expertise: string[] | null;
  skill_tags: string[] | null;
  equity_percentage: number | null;
  responsibilities: string | null;
  is_active: boolean;
  display_order: number;
}

const CATEGORY_COLORS: Record<string, string> = {
  founder: "bg-primary/10 text-primary",
  co_founder: "bg-accent/80 text-accent-foreground",
  key_hire: "bg-secondary text-secondary-foreground",
  advisor: "bg-muted text-muted-foreground",
};

const CATEGORY_LABELS: Record<string, string> = {
  founder: "Founder",
  co_founder: "Co-Founder",
  key_hire: "Key Hire",
  advisor: "Advisor",
};

export default function OrgStructureTab() {
  const { company } = useCompany();
  const [profiles, setProfiles] = useState<FounderProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!company?.id) return;
    (async () => {
      const { data } = await supabase
        .from("founder_profiles")
        .select("*")
        .eq("company_id", company.id)
        .eq("is_active", true)
        .order("display_order", { ascending: true });
      setProfiles((data ?? []) as FounderProfile[]);
      setLoading(false);
    })();
  }, [company?.id]);

  if (loading) return <div className="py-8 text-center text-muted-foreground">Loading...</div>;

  if (profiles.length === 0) {
    return (
      <EmptyState
        icon={Briefcase}
        title="No team profiles yet"
        description="Add your co-founders and key team members to showcase your organizational structure to investors."
      />
    );
  }

  // Group by category
  const grouped = profiles.reduce((acc, p) => {
    const cat = p.role_category || "key_hire";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(p);
    return acc;
  }, {} as Record<string, FounderProfile[]>);

  const categoryOrder = ["founder", "co_founder", "key_hire", "advisor"];

  return (
    <div className="space-y-8">
      {categoryOrder.map(cat => {
        const members = grouped[cat];
        if (!members?.length) return null;
        return (
          <div key={cat}>
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              {CATEGORY_LABELS[cat] || cat}s ({members.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {members.map(m => (
                <Card key={m.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-14 w-14">
                        <AvatarImage src={m.photo_url || undefined} />
                        <AvatarFallback className="text-lg font-semibold bg-primary/10 text-primary">
                          {m.full_name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold truncate">{m.full_name}</h4>
                        {m.title && <p className="text-sm text-muted-foreground">{m.title}</p>}
                        <Badge variant="outline" className={`mt-1 text-xs ${CATEGORY_COLORS[cat] || ""}`}>
                          {CATEGORY_LABELS[cat]}
                        </Badge>
                      </div>
                    </div>

                    {m.equity_percentage != null && m.equity_percentage > 0 && (
                      <div className="mt-3 flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">Equity:</span>
                        <span className="font-semibold">{m.equity_percentage}%</span>
                      </div>
                    )}

                    {m.responsibilities && (
                      <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{m.responsibilities}</p>
                    )}

                    {m.skill_tags && m.skill_tags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {m.skill_tags.map(t => (
                          <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
                        ))}
                      </div>
                    )}

                    <div className="mt-3 flex items-center gap-3">
                      {m.email && (
                        <a href={`mailto:${m.email}`} className="text-muted-foreground hover:text-foreground">
                          <Mail className="h-4 w-4" />
                        </a>
                      )}
                      {m.phone && (
                        <a href={`tel:${m.phone}`} className="text-muted-foreground hover:text-foreground">
                          <Phone className="h-4 w-4" />
                        </a>
                      )}
                      {m.linkedin_url && (
                        <a href={m.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground">
                          <Linkedin className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
