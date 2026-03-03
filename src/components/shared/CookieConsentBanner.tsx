import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Cookie } from "lucide-react";

const CONSENT_KEY = "firmyn_cookie_consent";

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(CONSENT_KEY);
    if (!consent) {
      const timer = setTimeout(() => setVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const accept = (level: "all" | "essential") => {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ level, timestamp: new Date().toISOString() }));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 p-4 animate-fade-in">
      <div className="mx-auto max-w-2xl rounded-xl border border-border bg-card shadow-lg p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Cookie className="h-5 w-5 text-primary mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground mb-1">Cookie & Data Notice</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              We use essential cookies for authentication and security. Analytics cookies help us improve the platform.
              By continuing, you agree to our{" "}
              <a href="/settings?tab=company" className="underline text-primary hover:text-primary/80">Privacy Policy</a>{" "}
              and{" "}
              <a href="/settings?tab=company" className="underline text-primary hover:text-primary/80">Terms of Use</a>.
              You can manage preferences anytime in Settings.
            </p>
            <div className="flex gap-2 mt-3">
              <Button size="sm" onClick={() => accept("all")}>
                Accept All
              </Button>
              <Button size="sm" variant="outline" onClick={() => accept("essential")}>
                Essential Only
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
