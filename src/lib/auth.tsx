import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { startSessionMonitor, stopSessionMonitor } from "@/lib/session-manager";
import { handleSupabaseError } from "@/lib/supabase-error-handler";
import { toast } from "sonner";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  loading: true,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const signOut = async () => {
    stopSessionMonitor();
    await supabase.auth.signOut();
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setLoading(false);

      if (event === "TOKEN_REFRESHED" && !session) {
        handleSupabaseError(new Error("Refresh Token Not Found"), "Session expired");
        signOut();
        return;
      }

      if (session) {
        startSessionMonitor(() => {
          toast.warning("Session expired due to inactivity. Please sign in again.");
          signOut();
        });
      } else {
        stopSessionMonitor();
      }
    });

    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        handleSupabaseError(error, "Session restore failed");
      }
      setSession(session);
      setLoading(false);
      if (session) {
        startSessionMonitor(() => {
          toast.warning("Session expired due to inactivity. Please sign in again.");
          signOut();
        });
      }
    });

    return () => {
      subscription.unsubscribe();
      stopSessionMonitor();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
