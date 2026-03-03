import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import firmynLogo from "@/assets/logo.png";
import { Separator } from "@/components/ui/separator";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [isStakeholder, setIsStakeholder] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [stakeholderRole, setStakeholderRole] = useState("incubator_admin");
  const [loading, setLoading] = useState(false);
  // const [googleLoading, setGoogleLoading] = useState(false);
  // const [appleLoading, setAppleLoading] = useState(false);
  const { toast } = useToast();

  // const handleGoogleSignIn = async () => {
  //   setGoogleLoading(true);
  //   try {
  //     const { error } = await lovable.auth.signInWithOAuth("google", {
  //       redirect_uri: window.location.origin,
  //     });
  //     if (error) throw error;
  //   } catch (err: any) {
  //     toast({ title: "Error", description: err.message, variant: "destructive" });
  //   } finally {
  //     setGoogleLoading(false);
  //   }
  // };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast({ title: "Check your email", description: "We sent you a password reset link." });
      setIsForgotPassword(false);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        console.log("Attempting sign in with:", email);
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        console.log("Sign in result:", { data, error });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { full_name: fullName } },
        });
        if (error) throw error;
        
        if (data.user) {
          if (isStakeholder) {
            // Register as stakeholder (incubator/investor/funding)
            await supabase.from("stakeholder_registrations").insert({
              user_id: data.user.id,
              email,
              full_name: fullName,
              organization_name: orgName || null,
              role_type: stakeholderRole,
            });
            toast({ title: "Registration submitted!", description: "Your stakeholder account is pending platform admin approval." });
          } else if (companyName.trim()) {
            // Register as startup
            await supabase.rpc("create_pending_company", {
              _user_id: data.user.id,
              _company_name: companyName.trim(),
              _user_email: email,
            });
            toast({ title: "Account registered!", description: "Your account is pending admin approval. You'll receive access once approved." });
          }
        }
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background p-4 overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/4 -right-1/4 h-[600px] w-[600px] rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-1/4 -left-1/4 h-[500px] w-[500px] rounded-full bg-firmyn-teal/5 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[300px] w-[300px] rounded-full bg-success/3 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md"
      >
        <Card className="border-border/50 shadow-2xl shadow-primary/5 backdrop-blur-sm bg-card/95">
          <CardHeader className="text-center pb-2">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.15, duration: 0.4 }}
              className="mx-auto mb-4"
            >
              <img src={firmynLogo} alt="Firmyn" className="h-14 w-auto object-contain" />
            </motion.div>
            <CardTitle className="text-2xl font-bold sr-only">Firmyn</CardTitle>
            <CardDescription className="text-sm">
              {isForgotPassword
                ? "Enter your email to reset your password"
                : isLogin
                  ? "Sign in to your account"
                  : isStakeholder
                    ? "Register as an incubator, investor, or funding agency"
                    : "Create your startup account"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isForgotPassword ? (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="resetEmail">Email</Label>
                  <Input id="resetEmail" type="email" value={email} onChange={e => setEmail(e.target.value)} required className="h-11" />
                </div>
                <Button type="submit" className="w-full h-11" disabled={loading}>
                  {loading ? "Sending..." : "Send Reset Link"}
                </Button>
                <div className="text-center">
                  <button onClick={() => setIsForgotPassword(false)} className="text-sm text-primary hover:underline">
                    ← Back to sign in
                  </button>
                </div>
              </form>
            ) : (
              <>
                {/* Google Sign-In */}
                {/* <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11 gap-3"
                  onClick={handleGoogleSignIn}
                  disabled={googleLoading}
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  {googleLoading ? "Signing in..." : "Continue with Google"}
                </Button> */}

                {/* <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11 gap-3"
                  onClick={async () => {
                    setAppleLoading(true);
                    try {
                      const { error } = await lovable.auth.signInWithOAuth("apple", {
                        redirect_uri: window.location.origin,
                      });
                      if (error) throw error;
                    } catch (err: any) {
                      toast({ title: "Error", description: err.message, variant: "destructive" });
                    } finally {
                      setAppleLoading(false);
                    }
                  }}
                  disabled={appleLoading}
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                  </svg>
                  {appleLoading ? "Signing in..." : "Continue with Apple"}
                </Button> */}

                {/* <div className="relative my-5">
                  <Separator />
                  <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-3 text-xs text-muted-foreground">
                    or
                  </span>
                </div> */}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {!isLogin && (
                    <>
                      {/* Toggle: Startup vs Stakeholder */}
                      <div className="flex rounded-lg border border-input overflow-hidden">
                        <button
                          type="button"
                          className={`flex-1 py-2 text-sm font-medium transition-colors ${!isStakeholder ? "bg-primary text-primary-foreground" : "hover:bg-accent/10"}`}
                          onClick={() => setIsStakeholder(false)}
                        >
                          🚀 Startup
                        </button>
                        <button
                          type="button"
                          className={`flex-1 py-2 text-sm font-medium transition-colors ${isStakeholder ? "bg-primary text-primary-foreground" : "hover:bg-accent/10"}`}
                          onClick={() => setIsStakeholder(true)}
                        >
                          🏢 Stakeholder
                        </button>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="fullName">Full Name</Label>
                        <Input id="fullName" value={fullName} onChange={e => setFullName(e.target.value)} required className="h-11" />
                      </div>

                      {isStakeholder ? (
                        <>
                          <div className="space-y-2">
                            <Label htmlFor="orgName">Organization Name</Label>
                            <Input id="orgName" value={orgName} onChange={e => setOrgName(e.target.value)} className="h-11" placeholder="e.g. Green Innovation Centre" />
                          </div>
                          <div className="space-y-2">
                            <Label>I am a…</Label>
                            <div className="grid grid-cols-2 gap-2">
                              {[
                                { value: "incubator_admin", label: "Incubation Centre", emoji: "🏛️" },
                                { value: "investor", label: "Investor", emoji: "💰" },
                                { value: "funding_reviewer", label: "Funding Agency", emoji: "🏦" },
                                { value: "mentor", label: "Mentor", emoji: "🎓" },
                              ].map(r => (
                                <button
                                  key={r.value}
                                  type="button"
                                  className={`rounded-lg border px-3 py-2 text-sm text-left transition-colors ${stakeholderRole === r.value ? "border-primary bg-primary/5 font-medium" : "border-input hover:bg-accent/5"}`}
                                  onClick={() => setStakeholderRole(r.value)}
                                >
                                  {r.emoji} {r.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2">
                          <Label htmlFor="companyName">Company / Startup Name</Label>
                          <Input id="companyName" value={companyName} onChange={e => setCompanyName(e.target.value)} required className="h-11" placeholder="e.g. Acme Technologies" />
                        </div>
                      )}
                    </>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required className="h-11" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      {isLogin && (
                        <button type="button" onClick={() => setIsForgotPassword(true)} className="text-xs text-primary hover:underline">
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} className="h-11" />
                  </div>
                  <Button type="submit" className="w-full h-11" disabled={loading}>
                    {loading ? "Please wait..." : isLogin ? "Sign In" : isStakeholder ? "Register as Stakeholder" : "Create Account"}
                  </Button>
                </form>
                <div className="mt-5 text-center text-sm text-muted-foreground">
                  {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
                  <button onClick={() => { setIsLogin(!isLogin); setIsStakeholder(false); }} className="text-primary hover:underline font-semibold">
                    {isLogin ? "Sign up" : "Sign in"}
                  </button>
                </div>
              </>
            )}
            <div className="mt-3 text-center">
              <a href="https://firmyn.in" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                ← Back to firmyn.in
              </a>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
