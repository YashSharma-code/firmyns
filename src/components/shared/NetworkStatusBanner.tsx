import { useState, useEffect } from "react";
import { WifiOff } from "lucide-react";

export default function NetworkStatusBanner() {
  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div className="fixed top-0 inset-x-0 z-[100] flex items-center justify-center gap-2 bg-destructive py-2 text-destructive-foreground text-xs font-medium">
      <WifiOff className="h-3.5 w-3.5" />
      You're offline — changes won't save until you reconnect.
    </div>
  );
}
