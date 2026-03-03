import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/shared/PageHeader";
import { Eye, Building2, Briefcase, ShieldCheck, Clock, CheckCircle2, XCircle } from "lucide-react";
import InvestorSnapshotTab from "./InvestorSnapshotTab";

// Placeholder for incubator view embedded inline
import { lazy, Suspense } from "react";
const IncubatorPortfolioView = lazy(() => import("@/pages/IncubatorPortfolioView"));

interface AccessRequest {
  id: string;
  requester: string;
  role: "incubator" | "investor";
  modules: string[];
  requestedAt: string;
  status: "pending" | "approved" | "rejected";
}

const MOCK_REQUESTS: AccessRequest[] = [
  {
    id: "1",
    requester: "Green Innovation Center",
    role: "incubator",
    modules: ["Finance", "Milestones", "Compliance"],
    requestedAt: "2026-02-25",
    status: "pending",
  },
  {
    id: "2",
    requester: "Seed Fund Partners",
    role: "investor",
    modules: ["Finance", "Cap Table", "Documents"],
    requestedAt: "2026-02-20",
    status: "approved",
  },
];

export default function StakeholderViewsTab() {
  const [subTab, setSubTab] = useState("requests");
  const [requests, setRequests] = useState<AccessRequest[]>(MOCK_REQUESTS);

  const handleApprove = (id: string) => {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status: "approved" } : r));
  };

  const handleReject = (id: string) => {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status: "rejected" } : r));
  };

  const pendingCount = requests.filter(r => r.status === "pending").length;

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Stakeholder Views"
        description="Manage access requests from incubators and investors. Approve or reject which modules they can view."
      />

      <Tabs value={subTab} onValueChange={setSubTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="requests" className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Access Requests
            {pendingCount > 0 && <Badge variant="secondary" className="ml-1 text-xs h-5 px-1.5">{pendingCount}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="incubator" className="flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5" /> Incubator View
          </TabsTrigger>
          <TabsTrigger value="investor" className="flex items-center gap-1.5">
            <Briefcase className="h-3.5 w-3.5" /> Investor Snapshot
          </TabsTrigger>
        </TabsList>

        <TabsContent value="requests">
          <div className="space-y-3">
            {requests.length === 0 && (
              <Card className="border-dashed">
                <CardContent className="py-10 text-center text-muted-foreground text-sm">
                  No access requests yet. Stakeholders will appear here when they request to view your data.
                </CardContent>
              </Card>
            )}
            {requests.map(req => (
              <Card key={req.id}>
                <CardContent className="py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        {req.role === "incubator" ? (
                          <Building2 className="h-4 w-4 text-primary" />
                        ) : (
                          <Briefcase className="h-4 w-4 text-primary" />
                        )}
                        <span className="font-medium text-sm">{req.requester}</span>
                        <Badge variant="outline" className="text-xs capitalize">{req.role}</Badge>
                        <Badge
                          variant={req.status === "approved" ? "default" : req.status === "rejected" ? "destructive" : "secondary"}
                          className="text-xs"
                        >
                          {req.status === "pending" && <Clock className="h-3 w-3 mr-1" />}
                          {req.status === "approved" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                          {req.status === "rejected" && <XCircle className="h-3 w-3 mr-1" />}
                          {req.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Requesting access to: {req.modules.join(", ")}
                      </p>
                      <p className="text-xs text-muted-foreground">Requested on {req.requestedAt}</p>
                    </div>
                    {req.status === "pending" && (
                      <div className="flex gap-2 shrink-0">
                        <Button size="sm" onClick={() => handleApprove(req.id)}>Approve</Button>
                        <Button size="sm" variant="outline" onClick={() => handleReject(req.id)}>Reject</Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="incubator">
          <Suspense fallback={<p className="text-sm text-muted-foreground py-8 text-center">Loading…</p>}>
            <IncubatorPortfolioView />
          </Suspense>
        </TabsContent>

        <TabsContent value="investor">
          <InvestorSnapshotTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
