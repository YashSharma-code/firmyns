import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Clock, LogOut } from "lucide-react";
import firmynLogo from "@/assets/logo.png";

export default function PendingApproval() {
  const { signOut, user } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="max-w-md w-full text-center">
        <CardHeader>
          <img src={firmynLogo} alt="Firmyn" className="h-10 w-auto mx-auto mb-4" />
          <div className="mx-auto mb-2 rounded-full bg-amber-100 dark:bg-amber-900/30 p-3 w-fit">
            <Clock className="h-8 w-8 text-amber-600 dark:text-amber-400" />
          </div>
          <CardTitle className="text-xl">Account Pending Approval</CardTitle>
          <CardDescription>
            Your account ({user?.email}) has been registered successfully and is awaiting admin approval. You'll receive access once approved.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            A platform administrator will review and approve your access. This usually happens within 24–48 hours.
          </p>
          <Button variant="outline" onClick={signOut} className="gap-2">
            <LogOut className="h-4 w-4" /> Sign Out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
