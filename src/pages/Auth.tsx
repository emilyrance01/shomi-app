import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, ArrowLeft, User, Building2, Check, X, Eye, EyeOff } from 'lucide-react';

const Auth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialMode = searchParams.get('mode') === 'signup' ? false : true;
  
  const [isLogin, setIsLogin] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState<'personal' | 'business' | ''>('');
  const [signupStep, setSignupStep] = useState(0); // 0: account type, 1: credentials
  const [loading, setLoading] = useState(false);
  const [showPasswordRequirements, setShowPasswordRequirements] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { user, signIn, signUp } = useAuth();
  const { toast } = useToast();

  // Password validation
  const passwordRequirements = [
    { label: 'At least 6 characters', test: (pwd: string) => pwd.length >= 6 },
    { label: 'Contains a number', test: (pwd: string) => /\d/.test(pwd) },
    { label: 'Contains a lowercase letter', test: (pwd: string) => /[a-z]/.test(pwd) },
    { label: 'Contains an uppercase letter', test: (pwd: string) => /[A-Z]/.test(pwd) },
  ];

  const isPasswordValid = passwordRequirements.every(req => req.test(password));

  const handleForgotPassword = async () => {
    if (!resetEmail) {
      toast({
        title: "Email Required",
        description: "Please enter your email address to reset your password.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/auth?reset=true`,
      });

      if (error) throw error;

      toast({
        title: "Check Your Email! 📧",
        description: "We've sent you a password reset link. Please check your email and follow the instructions.",
      });
      setShowForgotPassword(false);
      setResetEmail('');
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send password reset email. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Don't manually redirect here - let useAccountRedirect handle it
  // This prevents premature redirects before account type is determined

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (isLogin) {
      const { error } = await signIn(email, password);
      if (error) {
        setLoading(false);
        // Provide more specific error messages
        let errorMessage = error.message;
        
        if (error.message.includes('Invalid login credentials')) {
          errorMessage = "Invalid email or password. Please check your credentials and try again.";
        } else if (error.message.includes('Email not confirmed')) {
          errorMessage = "Please check your email to confirm your account before logging in.";
        }
        
        toast({
          title: "Login Failed",
          description: errorMessage,
          variant: "destructive",
        });
        return;
      }
      // Login successful - check for pending invite
      const pendingToken = localStorage.getItem('pending_invite_token');
      if (pendingToken) {
        localStorage.removeItem('pending_invite_token');
        navigate(`/invite/${pendingToken}`);
      }
      setLoading(false);
    } else {
      // For signup, handle step by step
      if (signupStep === 0) {
        if (accountType === 'business') {
          setSignupStep(3); // Jump to business form
        } else {
          setSignupStep(1); // Continue with personal signup
        }
        setLoading(false);
        return;
      }

      // Step 1: Create account
      const { error } = await signUp(email, password);
      if (error) {
        setLoading(false);
        // Check for weak password error
        if (error.message.includes('weak') || error.message.includes('pwned')) {
          toast({
            title: "Password Too Weak",
            description: "This password has been found in data breaches and is not secure. Please choose a unique password that hasn't been used elsewhere.",
            variant: "destructive",
          });
          setSignupStep(1); // Go back to password step
        }
        // Check if user already exists
        else if (error.message.includes('already registered') || error.message.includes('User already registered')) {
          toast({
            title: "Account Already Exists",
            description: "This email is already registered. Please log in instead or use password recovery if you forgot your password.",
            variant: "destructive",
          });
          setIsLogin(true);
          setSignupStep(0);
        } else {
          toast({
            title: "Error", 
            description: error.message,
            variant: "destructive",
          });
        }
        return;
      }
      
      // Account created successfully — send welcome email
      try {
        await supabase.functions.invoke('send-transactional-email', {
          body: {
            templateName: 'welcome-email',
            recipientEmail: email,
            idempotencyKey: `welcome-${email}-${Date.now()}`,
            templateData: { name: email.split('@')[0] },
          },
        });
      } catch (e) {
        console.warn('Welcome email failed (non-blocking):', e);
      }

      // Check for pending invite token
      const pendingToken = localStorage.getItem('pending_invite_token');
      if (pendingToken) {
        localStorage.removeItem('pending_invite_token');
        toast({
          title: "Account Created! 🎉",
          description: "Joining the event...",
        });
        await new Promise(resolve => setTimeout(resolve, 800));
        navigate(`/invite/${pendingToken}`);
      } else {
        toast({
          title: "Account Created! 🎉",
          description: "Let's set up your profile...",
        });
        await new Promise(resolve => setTimeout(resolve, 800));
        navigate('/onboarding');
      }
    }

    setLoading(false);
  };


  // Profile and preferences are now handled by the Onboarding page

  const resetSignupFlow = () => {
    setSignupStep(0);
    setAccountType('');
  };
  return (
    <div className="min-h-screen bg-gradient-background flex items-center justify-center p-4">
      <div className={`w-full max-w-full space-y-4 sm:space-y-6 ${signupStep === 3 ? 'max-w-sm sm:max-w-lg lg:max-w-2xl' : 'max-w-md'}`}>
        {/* Header */}
        <div className="text-center space-y-3">
          <Button 
            variant="ghost" 
            size="sm" 
            className="mb-2 sm:mb-4 text-sm"
            onClick={() => navigate('/')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <img src="/lovable-uploads/3675a12b-af39-4fd9-9be2-89fa5c5d8bb1.png" alt="Shomi" className="h-10 sm:h-12 mx-auto" />
          <p className="text-muted-foreground text-sm sm:text-base">
            {isLogin ? 'Welcome back!' : 'Join the community'}
          </p>
        </div>


        {/* Auth Form */}
        <Card className="bg-card/60 backdrop-blur-sm border-border/30">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">
              {isLogin 
                ? 'Sign in' 
                : signupStep === 0
                  ? 'Choose Account Type'
                  : 'Create account'
              }
            </CardTitle>
            <CardDescription className="text-center">
              {isLogin 
                ? 'Enter your email and password to access your account'
                : signupStep === 0
                  ? 'Choose your account type to get started'
                  : "Just a few quick details and you're all set!"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLogin || signupStep === 1 ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => setShowPasswordRequirements(true)}
                      required
                      disabled={loading}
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
                  
                  {/* Forgot Password Link - only show on login */}
                  {isLogin && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotPassword(true);
                          setResetEmail(email);
                        }}
                        className="text-sm text-primary hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}
                  
                  {/* Password Requirements - shown on focus during signup */}
                  {!isLogin && (showPasswordRequirements || password) && (
                    <div className="space-y-2 p-3 bg-muted/50 rounded-md border border-border/50">
                      <p className="text-sm font-medium text-foreground">Password requirements:</p>
                      {passwordRequirements.map((req, index) => {
                        const isMet = req.test(password);
                        return (
                          <div key={index} className="flex items-center gap-2 text-sm">
                            {isMet ? (
                              <Check className="h-4 w-4 text-green-500 shrink-0" />
                            ) : (
                              <X className="h-4 w-4 text-muted-foreground shrink-0" />
                            )}
                            <span className={isMet ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}>
                              {req.label}
                            </span>
                          </div>
                        );
                      })}
                      <div className="pt-2 border-t border-border/30">
                        <p className="text-xs text-muted-foreground">
                          💡 Use a unique password you haven't used elsewhere
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                  <Button 
                    type="submit" 
                    className="w-full bg-gradient-primary"
                    disabled={loading || (!isLogin && !isPasswordValid)}
                  >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isLogin ? 'Sign in' : 'Create Account'}
                </Button>
              </form>
            ) : signupStep === 0 ? (
              /* Step 0: Account Type Selection */
              <div className="space-y-4">
                <div className="grid gap-4">
                  <Button
                    variant={accountType === 'personal' ? 'default' : 'outline'}
                    className="h-auto p-6 flex flex-col items-center space-y-2"
                    onClick={() => {
                      setAccountType('personal');
                      setSignupStep(1);
                    }}
                  >
                    <User className="h-8 w-8" />
                    <div className="text-center">
                      <div className="font-semibold">Personal Account</div>
                      <div className="text-sm text-muted-foreground">For discovering and attending events</div>
                    </div>
                  </Button>
                  
                  <Button
                    variant={accountType === 'business' ? 'default' : 'outline'}
                    className="h-auto p-6 flex flex-col items-center space-y-2"
                    onClick={() => {
                      navigate('/business/create');
                    }}
                  >
                    <Building2 className="h-8 w-8" />
                    <div className="text-center">
                      <div className="font-semibold">Business Account</div>
                      <div className="text-sm text-muted-foreground">For hosting and managing events</div>
                    </div>
                  </Button>
                </div>
              </div>
            ) : null}

            {/* Social Login - Only show on login or credentials step */}
            {(isLogin || signupStep === 1) && (
              <div className="space-y-3 mt-6">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                      Or continue with
                    </span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    onClick={async () => {
                      setLoading(true);
                      try {
                        const { error } = await supabase.auth.signInWithOAuth({
                          provider: 'google',
                          options: {
                            redirectTo: `${window.location.origin}/`
                          }
                        });
                        if (error) throw error;
                      } catch (error: any) {
                        toast({
                          title: "Error",
                          description: error.message,
                          variant: "destructive",
                        });
                      } finally {
                        setLoading(false);
                      }
                    }}
                    disabled={loading}
                  >
                    <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                      <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    Google
                  </Button>
                  
                  <Button
                    variant="outline"
                    onClick={async () => {
                      setLoading(true);
                      try {
                        const { error } = await supabase.auth.signInWithOAuth({
                          provider: 'apple',
                          options: {
                            redirectTo: `${window.location.origin}/`
                          }
                        });
                        if (error) throw error;
                      } catch (error: any) {
                        toast({
                          title: "Error",
                          description: error.message,
                          variant: "destructive",
                        });
                      } finally {
                        setLoading(false);
                      }
                    }}
                    disabled={loading}
                  >
                    <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                    </svg>
                    Apple
                  </Button>
                </div>
              </div>
            )}

            <div className="mt-4 text-center">
              <Button
                variant="link"
                onClick={() => {
                  setIsLogin(!isLogin);
                  resetSignupFlow();
                }}
                disabled={loading}
                className="text-muted-foreground hover:text-foreground"
              >
                {isLogin 
                  ? "Don't have an account? Sign up"
                  : "Already have an account? Sign in"
                }
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Forgot Password Dialog */}
      <AlertDialog open={showForgotPassword} onOpenChange={setShowForgotPassword}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset Your Password</AlertDialogTitle>
            <AlertDialogDescription>
              Enter your email address and we'll send you a link to reset your password.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Label htmlFor="reset-email">Email</Label>
            <Input
              id="reset-email"
              type="email"
              placeholder="your@email.com"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              disabled={loading}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleForgotPassword}
              disabled={loading}
              className="bg-gradient-primary"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Send Reset Link
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Auth;