import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Building2, Music, Users, Landmark, Megaphone, Eye, EyeOff, Loader2, Mail, Globe, MapPin } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { AddressAutocomplete } from "@/components/AddressAutocomplete";
import { useAuth } from "@/hooks/useAuth";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const BUSINESS_TYPES = [
  { value: 'venue', label: 'Venue', icon: Landmark, desc: 'Bar, club, theatre, stadium' },
  { value: 'band', label: 'Band / Act', icon: Music, desc: 'Musicians, DJs, performers' },
  { value: 'team', label: 'Team / Org', icon: Users, desc: 'Sports team, community group' },
  { value: 'host', label: 'Promoter', icon: Megaphone, desc: 'Event organiser, promoter' },
] as const;

export default function BusinessCreate() {
  const [isLoading, setIsLoading] = useState(false);
  const [organizationName, setOrganizationName] = useState("");
  const [location, setLocation] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [businessType, setBusinessType] = useState<string>("");
  
  // Auth fields for new users
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const { user } = useAuth();
  const { refreshRoles, switchRole } = useUnifiedAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const isLoggedIn = !!user;

  const createBusinessProfile = async (userId: string, userEmail: string) => {
    const { error: hostError } = await supabase
      .from('hosts')
      .insert({
        user_id: userId,
        organization_name: organizationName,
        contact_person: organizationName,
        business_email: userEmail,
        business_address: location || null,
        website_url: websiteUrl || null,
        business_type: businessType as any,
        verification_status: 'verified',
        subscription_plan: 'free'
      });

    if (hostError) throw hostError;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!businessType) {
      toast({ title: "Select a type", description: "Please choose what kind of business you are.", variant: "destructive" });
      return;
    }

    setIsLoading(true);

    try {
      if (isLoggedIn) {
        await createBusinessProfile(user.id, user.email || email);
        await refreshRoles();
        switchRole('host');
        toast({ title: "You're all set! 🎉", description: "Your business account is ready. Start creating events!" });
        navigate("/host/dashboard");
      } else {
        // Sign up with retry-safe approach
        let signUpData;
        try {
          const result = await supabase.auth.signUp({ email, password });
          if (result.error) {
            if (result.error.message.includes('already registered') || result.error.message.includes('User already registered')) {
              toast({ title: "Account already exists", description: "Please sign in first, then create your business profile.", variant: "destructive" });
            } else if (result.error.message.includes('weak') || result.error.message.includes('pwned')) {
              toast({ title: "Password too weak", description: "Please choose a stronger, unique password.", variant: "destructive" });
            } else if (result.error.message.includes('network') || result.error.message.includes('fetch') || result.error.message.includes('Failed to fetch')) {
              toast({ title: "Connection issue", description: "Please check your internet connection and try again.", variant: "destructive" });
            } else {
              toast({ title: "Error", description: result.error.message, variant: "destructive" });
            }
            setIsLoading(false);
            return;
          }
          signUpData = result.data;
        } catch (networkErr: any) {
          toast({ title: "Connection issue", description: "Could not reach the server. Please check your internet and try again.", variant: "destructive" });
          setIsLoading(false);
          return;
        }

        const userId = signUpData?.user?.id;

        if (!userId) {
          toast({ title: "Something went wrong", description: "Could not create your account. Please try again.", variant: "destructive" });
          setIsLoading(false);
          return;
        }

        // Wait for the profile trigger to complete, with retries for slow connections
        let profileReady = false;
        for (let attempt = 0; attempt < 5; attempt++) {
          await new Promise(resolve => setTimeout(resolve, 800));
          const { data: profile } = await supabase
            .from('profiles')
            .select('id')
            .eq('user_id', userId)
            .maybeSingle();
          if (profile) {
            profileReady = true;
            break;
          }
        }

        if (profileReady) {
          await supabase
            .from('profiles')
            .update({ display_name: organizationName })
            .eq('user_id', userId);
        }

        await createBusinessProfile(userId, email);

        // Give auth state a moment to settle before refreshing roles
        await new Promise(resolve => setTimeout(resolve, 500));
        
        try {
          await refreshRoles();
          switchRole('host');
        } catch (roleErr) {
          console.warn('Role refresh after signup had an issue, continuing:', roleErr);
        }

        toast({ title: "You're all set! 🎉", description: "Your account and business profile are ready!" });
        navigate("/host/dashboard");
      }
    } catch (error: any) {
      toast({ title: "Error creating business account", description: error.message || "Something went wrong.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-md mx-auto px-4 py-6">
        <div className="mb-4">
          <Link to="/" className="inline-flex items-center justify-center h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </div>

        <Card className="shadow-lg border-border/50">
          <CardHeader className="text-center pb-4">
            <div className="mx-auto mb-3 p-3 bg-primary/10 rounded-full w-fit">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-2xl">Get Started</CardTitle>
            <CardDescription>Set up your business account in seconds</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Business Type Selector */}
              <div className="space-y-2">
                <Label>What are you? *</Label>
                <div className="grid grid-cols-2 gap-2">
                  {BUSINESS_TYPES.map(({ value, label, icon: Icon, desc }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setBusinessType(value)}
                      className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-all text-center ${
                        businessType === value
                          ? 'border-primary bg-primary/5 text-foreground'
                          : 'border-border hover:border-primary/40 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      <span className="text-sm font-medium">{label}</span>
                      <span className="text-[10px] leading-tight">{desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="organization">Business Name *</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="organization"
                    type="text"
                    placeholder="Your business or venue name"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <AddressAutocomplete
                value={location}
                onChange={(address) => setLocation(address)}
                placeholder="City or address"
                label="Location"
              />

              <div className="space-y-2">
                <Label htmlFor="website">Website / Link</Label>
                <div className="relative">
                  <Globe className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="website"
                    type="url"
                    placeholder="https://yourbusiness.com"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Account fields — only shown if not logged in */}
              {!isLoggedIn && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email *</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="you@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password *</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Min 6 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </>
              )}
              
              <Button type="submit" className="w-full" disabled={isLoading || !businessType || (!isLoggedIn && (!email || password.length < 6))}>
                {isLoading ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Setting up...</>
                ) : (
                  "Create Business Account"
                )}
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                {isLoggedIn 
                  ? "Add more details from your profile later."
                  : <>Already have an account? <Link to="/auth" className="text-primary hover:underline">Sign in</Link> first.</>
                }
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
