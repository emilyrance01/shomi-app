import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [verifying, setVerifying] = useState(true);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const token = searchParams.get('token');
  const redirectUrl = searchParams.get('redirect');

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setError('Invalid verification link');
        setVerifying(false);
        return;
      }

      try {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: token,
          type: 'email'
        });

        if (error) {
          throw error;
        }

        setVerified(true);
        toast({
          title: "Email Verified!",
          description: "Your email has been successfully verified. Welcome to Shomi!",
        });

        // Redirect after a short delay
        setTimeout(() => {
          navigate(redirectUrl || '/dashboard');
        }, 2000);

      } catch (error: any) {
        console.error('Email verification error:', error);
        setError(error.message || 'Failed to verify email');
        toast({
          title: "Verification Failed",
          description: error.message || 'Failed to verify email. Please try again.',
          variant: "destructive",
        });
      } finally {
        setVerifying(false);
      }
    };

    verifyEmail();
  }, [token, redirectUrl, navigate, toast]);

  return (
    <div className="min-h-screen bg-gradient-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-3">
          <img src="/lovable-uploads/3675a12b-af39-4fd9-9be2-89fa5c5d8bb1.png" alt="Shomi" className="h-12 mx-auto" />
          <p className="text-muted-foreground">Email Verification</p>
        </div>

        <Card className="bg-card/60 backdrop-blur-sm border-border/30">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center space-x-2">
              {verifying && <Loader2 className="h-5 w-5 animate-spin" />}
              {verified && <CheckCircle className="h-5 w-5 text-green-500" />}
              {error && <XCircle className="h-5 w-5 text-red-500" />}
              <span>
                {verifying && 'Verifying Email...'}
                {verified && 'Email Verified!'}
                {error && 'Verification Failed'}
              </span>
            </CardTitle>
            <CardDescription>
              {verifying && 'Please wait while we verify your email address.'}
              {verified && 'Your email has been successfully verified. Redirecting...'}
              {error && 'There was an issue verifying your email address.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            {verified && (
              <div className="space-y-4">
                <p className="text-green-600 dark:text-green-400">
                  Welcome to Shomi! You can now access all features.
                </p>
                <Button onClick={() => navigate('/dashboard')} className="bg-gradient-primary">
                  Go to Dashboard
                </Button>
              </div>
            )}
            
            {error && (
              <div className="space-y-4">
                <p className="text-red-600 dark:text-red-400">
                  {error}
                </p>
                <div className="space-y-2">
                  <Button onClick={() => navigate('/auth')} variant="outline" className="w-full">
                    Back to Login
                  </Button>
                  <Button onClick={() => window.location.reload()} className="w-full">
                    Try Again
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}