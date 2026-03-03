import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Compass, Briefcase, Heart, FileText, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import TrancheUtilizationWidget from "@/components/shared/TrancheUtilizationWidget";
import { format } from "date-fns";

interface AccessGrant {
  id: string;
  company_id: string;
  access_level: string;
  is_active: boolean;
  granted_at: string;
  companies: { name: string } | null;
}

interface Interest {
  id: string;
  company_id: string;
  interest_level: string;
  document_access_requested: boolean;
  access_approved: boolean;
  created_at: string;
  notes: string | null;
}

export default function InvestorDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [grants, setGrants] = useState<AccessGrant[]>([]);
  const [interests, setInterests] = useState<Interest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [grantsRes, interestsRes] = await Promise.all([
        supabase.from("startup_access_grants")
          .select("id, company_id, access_level, is_active, granted_at, companies:company_id(name)")
          .eq("granted_to_user_id", user.id).eq("role_type", "investor").eq("is_active", true),
        supabase.from("investor_interests")
          .select("*").eq("investor_user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);
      setGrants((grantsRes.data ?? []) as unknown as AccessGrant[]);
      setInterests((interestsRes.data ?? []) as Interest[]);
      setLoading(false);
    };
    load();
  }, [user]);

  return (
    <div className="animate-fade-in">
      <PageHeader title="Investor Dashboard" description="Discover startups and manage your portfolio interests" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <StatCard title="Startups Shared" value={String(grants.length)} icon={Eye} />
        <StatCard title="Interests Logged" value={String(interests.length)} icon={Heart} />
        <StatCard title="Access Approved" value={String(interests.filter(i => i.access_approved).length)} icon={FileText} />
      </div>

      <Tabs defaultValue="portfolio">
        <TabsList className="mb-4">
          <TabsTrigger value="portfolio"><Briefcase className="h-3.5 w-3.5 mr-1" />My Portfolio</TabsTrigger>
          <TabsTrigger value="interests"><Heart className="h-3.5 w-3.5 mr-1" />My Interests</TabsTrigger>
        </TabsList>

        <TabsContent value="portfolio">
          {grants.length === 0 ? (
            <EmptyState icon={Briefcase} title="No startups shared with you" description="Startups will appear here when founders grant you access." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
               {grants.map(g => (
                 <Card key={g.id}>
                   <CardHeader className="pb-2">
                     <CardTitle className="text-base">{g.companies?.name || "Startup"}</CardTitle>
                   </CardHeader>
                   <CardContent className="space-y-2">
                     <div className="flex items-center gap-2 mb-2">
                       <Badge variant="outline" className="capitalize">{g.access_level}</Badge>
                       <Badge>Active</Badge>
                     </div>
                     <p className="text-xs text-muted-foreground">
                       Access granted {format(new Date(g.granted_at), "dd MMM yyyy")}
                     </p>
                     <TrancheUtilizationWidget companyId={g.company_id} compact />
                   </CardContent>
                 </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="interests">
          {interests.length === 0 ? (
            <EmptyState icon={Heart} title="No interests yet" description="Express interest in startups to track them here." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Startup</TableHead>
                  <TableHead>Interest</TableHead>
                  <TableHead>Doc Access</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {interests.map(i => (
                  <TableRow key={i.id}>
                    <TableCell className="font-mono text-xs">{i.company_id.slice(0, 8)}…</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{i.interest_level.replace("_", " ")}</Badge>
                    </TableCell>
                    <TableCell>
                      {i.document_access_requested ? (
                        i.access_approved ? <Badge>Approved</Badge> : <Badge variant="secondary">Pending</Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">Not requested</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(i.created_at), "dd MMM yyyy")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
